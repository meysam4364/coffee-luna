
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CouponsService } from "../coupons/coupons.service";
import { SmsService } from "../sms/sms.service";
import { CreateCustomerClubRuleDto } from "./dto/create-customer-club-rule.dto";
import { Prisma } from "@prisma/client";
import { randomBytes, randomUUID } from "node:crypto";

@Injectable()
export class CustomerClubService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly smsService: SmsService,
  ) {}



async trackCartActivity(userId: number) {
  const user = await this.prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, phone: true, isActive: true },
  });

  if (!user?.isActive || !user.phone?.trim()) {
    return null;
  }

  const now = new Date();

  const updateExistingCart = async () => {
    const activeCart = await this.prisma.customerClubCart.findFirst({
      where: { userId, status: "ACTIVE" },
      orderBy: { updatedAt: "desc" },
    });

    if (!activeCart) {
      return null;
    }

    const [, updatedCart] = await this.prisma.$transaction([
      this.prisma.customerClubSend.updateMany({
        where: {
          cartId: activeCart.id,
          kind: "ABANDONED_CART",
          status: "PENDING",
        },
        data: {
          status: "CANCELLED",
          error: "Cart activity changed; reminder must be rescheduled",
        },
      }),
      this.prisma.customerClubCart.update({
        where: { id: activeCart.id },
        data: { lastActivityAt: now },
      }),
    ]);

    return updatedCart;
  };

  const existingCart = await updateExistingCart();

  if (existingCart) {
    return existingCart;
  }

  try {
    return await this.prisma.customerClubCart.create({
      data: {
        userId,
        cartKey: `cart-${randomUUID()}`,
        status: "ACTIVE",
        lastActivityAt: now,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      // Another concurrent request may have created the active cart.
      const concurrentCart = await updateExistingCart();

      if (concurrentCart) {
        return concurrentCart;
      }
    }

    throw error;
  }
}




async enqueueCampaign(campaignId: number) {
  return this.prisma.$transaction(async (tx) => {
    const campaign = await tx.customerClubCampaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException("Customer Club campaign not found");
    }

    if (campaign.status !== "DRAFT") {
      throw new BadRequestException(
        "Only a draft campaign can be queued",
      );
    }

    const config = campaign.audienceConfig as
      | { since?: string; manualPhones?: string[] }
      | null;

    const where: any = {
      isActive: true,
      phone: { not: null },
    };

    const successfulOrder = {
      paymentStatus: "PAID" as const,
      status: "DELIVERED" as const,
    };

    if (campaign.audienceType === "NO_PURCHASE") {
      where.orders = { some: successfulOrder };
    } else if (campaign.audienceType === "NOT_PURCHASED_SINCE") {
      if (!config?.since || Number.isNaN(Date.parse(config.since))) {
        throw new BadRequestException("Invalid audience since date");
      }

      where.orders = {
        none: {
          ...successfulOrder,
          createdAt: { gte: new Date(config.since) },
        },
      };
    } else if (campaign.audienceType !== "ALL_WITH_PHONE") {
      throw new BadRequestException("Unsupported campaign audience");
    }

    const users = await tx.user.findMany({
      where,
      select: { id: true, name: true, phone: true, family: true },
      orderBy: { id: "asc" },
    });

    type CampaignRecipient = {
      eventKey: string;
      userId: number | null;
      phone: string;
      name: string;
      family: string;
    };

    const seenPhones = new Set<string>();

    const getPhoneKey = (phone: string) => {
      try {
        return this.normalizeManualPhone(phone);
      } catch {
        return phone.trim();
      }
    };

    const customerRecipients: CampaignRecipient[] = users
      .filter((user) => {
            if (!user.phone?.trim()) {
      return false;
    }

    try {
      this.normalizeManualPhone(user.phone);
    } catch {
      return false;
    }

    const key = getPhoneKey(user.phone);

        if (seenPhones.has(key)) {
          return false;
        }

        seenPhones.add(key);
        return true;
      })
      .map((user) => ({
        eventKey: `campaign:${campaignId}:user:${user.id}`,
        userId: user.id,
        phone: user.phone!,
        name: user.name,
        family: user.family ?? "",
      }));

    const manualRecipients: CampaignRecipient[] = [];

    for (const rawPhone of config?.manualPhones ?? []) {
      const phone = this.normalizeManualPhone(rawPhone);

      if (seenPhones.has(phone)) {
        continue;
      }

      seenPhones.add(phone);

      manualRecipients.push({
        eventKey: `campaign:${campaignId}:phone:${phone}`,
        userId: null,
        phone,
        name: "دوست عزیز",
        family: "",
      });
    }

    const recipients = [
      ...customerRecipients,
      ...manualRecipients,
    ];

    if (recipients.length === 0) {
      throw new BadRequestException(
        "No eligible customers or manual phone numbers were found",
      );
    }

    // Claim the draft inside the same transaction to prevent double queueing.
    const claimed = await tx.customerClubCampaign.updateMany({
      where: { id: campaignId, status: "DRAFT" },
      data: {
        status: "QUEUED",
        scheduledAt: new Date(),
      },
    });

    if (claimed.count !== 1) {
      throw new BadRequestException(
        "This campaign has already been queued or changed",
      );
    }

    const result = await tx.customerClubSend.createMany({
      data: recipients.map((recipient) => ({
        eventKey: recipient.eventKey,
        kind: "CAMPAIGN",
        status: "PENDING",
        campaignId,
        userId: recipient.userId,
        phone: recipient.phone,
        message: campaign.messageTemplate
          .replace(/{{\s*name\s*}}/g, recipient.name)
          .replace(/{{\s*family\s*}}/gi, recipient.family),
        scheduledAt: new Date(),
      })),
      skipDuplicates: true,
    });

    return {
      campaignId,
      status: "QUEUED",
      eligibleCount: recipients.length,
      queuedCount: result.count,
      sendsSms: false,
      message:
        "Campaign queued. The worker will process pending messages.",
    };
  });
}




async cancelCartReminders(cartId: number) {
  return this.prisma.$transaction([
    this.prisma.customerClubSend.updateMany({
      where: {
        cartId,
        kind: "ABANDONED_CART",
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
        error: "Cart is no longer eligible for reminders",
      },
    }),
    this.prisma.customerClubCart.updateMany({
      where: { id: cartId, status: "ACTIVE" },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
      },
    }),
  ]);
}


async failExhaustedSends() {
  const now = new Date();
  const claimExpiredBefore = new Date(now.getTime() - 5 * 60 * 1000);

  const result = await this.prisma.customerClubSend.updateMany({
    where: {
      status: "PENDING",
      attempts: { gte: 3 },
      sendStartedAt: null,
      OR: [
        {
          claimedAt: null,
          claimToken: null,
        },
        {
          claimedAt: { lte: claimExpiredBefore },
        },
      ],
    },
    data: {
      status: "FAILED",
      claimedAt: null,
      claimToken: null,
      error: "Maximum claim attempts reached before sending started",
    },
  });

  return {
    failed: result.count,
    smsSent: false,
  };
}

async markStaleStartedSendsUnknown() {
  const now = new Date();
  const claimExpiredBefore = new Date(now.getTime() - 5 * 60 * 1000);

  const result = await this.prisma.customerClubSend.updateMany({
    where: {
      status: "PENDING",
      sendStartedAt: { not: null },
      claimedAt: { lte: claimExpiredBefore },
      claimToken: { not: null },
    },
    data: {
      status: "UNKNOWN",
      claimedAt: null,
      claimToken: null,
      sentAt: null,
      error: "SMS delivery status is unknown; automatic retry is disabled",
    },
  });

  return {
    markedUnknown: result.count,
    smsSent: false,
  };
}

async cancelAbandonedCartRemindersAfterOrder(userId: number) {
  const now = new Date();

  return this.prisma.$transaction(async (tx) => {
    // Cancel pending WIN_BACK messages independently of active carts.
    const cancelledWinBack = await tx.customerClubSend.updateMany({
      where: {
        userId,
        kind: "WIN_BACK",
        status: "PENDING",
        sendStartedAt: null,
      },
      data: {
        status: "CANCELLED",
        error: "New order created; win-back message cancelled",
      },
    });

    const activeCarts = await tx.customerClubCart.findMany({
      where: {
        userId,
        status: "ACTIVE",
      },
      select: {
        id: true,
      },
    });

    if (activeCarts.length === 0) {
      return {
        cancelledReminders: cancelledWinBack.count,
        cancelledWinBack: cancelledWinBack.count,
        cancelledCarts: 0,
      };
    }

    const cartIds = activeCarts.map((cart) => cart.id);

    const cancelledSends = await tx.customerClubSend.updateMany({
      where: {
        cartId: { in: cartIds },
        kind: "ABANDONED_CART",
        status: "PENDING",
        sendStartedAt: null,
      },
      data: {
        status: "CANCELLED",
        error: "Order created; abandoned-cart reminder cancelled",
      },
    });

    const cancelledCarts = await tx.customerClubCart.updateMany({
      where: {
        id: { in: cartIds },
        status: "ACTIVE",
      },
      data: {
        status: "CONVERTED",
        convertedAt: now,
      },
    });

    return {
      cancelledReminders: cancelledSends.count + cancelledWinBack.count,
      cancelledWinBack: cancelledWinBack.count,
      cancelledCarts: cancelledCarts.count,
    };
  });
}


async convertCartIfEmpty(userId: number) {
  const remainingItems = await this.prisma.cartItem.count({
    where: { userId },
  });

  if (remainingItems > 0) {
    return { converted: false, reason: "CART_NOT_EMPTY" };
  }

  const activeCarts = await this.prisma.customerClubCart.findMany({
    where: { userId, status: "ACTIVE" },
    select: { id: true },
  });

  const now = new Date();

  for (const cart of activeCarts) {
    await this.prisma.$transaction([
      this.prisma.customerClubSend.updateMany({
        where: {
          cartId: cart.id,
          kind: "ABANDONED_CART",
          status: "PENDING",
        },
        data: {
          status: "CANCELLED",
          error: "Cart converted to an order",
        },
      }),
      this.prisma.customerClubCart.updateMany({
        where: { id: cart.id, status: "ACTIVE" },
        data: {
          status: "CONVERTED",
          convertedAt: now,
        },
      }),
    ]);
  }

  return { converted: activeCarts.length > 0 };
}


  async findRules() {
    return this.prisma.customerClubRule.findMany({
      orderBy: [{ type: "asc" }, { stepOrder: "asc" }, { id: "asc" }],
    });
  }

  async createRule(dto: CreateCustomerClubRuleDto) {
    if (dto.couponType && dto.couponValue === undefined) {
      throw new BadRequestException(
        "couponValue is required when couponType is set",
      );
    }
    if (
  dto.couponType === "percent" &&
  (dto.couponValue! <= 0 || dto.couponValue! > 100)
) {
  throw new BadRequestException(
    "Percentage coupon value must be greater than 0 and at most 100",
  );
}

if (dto.couponType === "fixed" && dto.couponValue! <= 0) {
  throw new BadRequestException(
    "Fixed coupon value must be greater than 0",
  );
}

    if (dto.type === "ABANDONED_CART") {
      const duplicate = await this.prisma.customerClubRule.findFirst({
        where: {
          type: dto.type,
          stepOrder: dto.stepOrder ?? 1,
        },
      });

      if (duplicate) {
        throw new BadRequestException(
          "A rule with this stepOrder already exists for abandoned carts",
        );
      }
    }

    if (
  dto.couponMaxOrder !== undefined &&
  dto.couponMinOrder !== undefined &&
  dto.couponMaxOrder < dto.couponMinOrder
) {
  throw new BadRequestException(
    "Maximum order amount cannot be less than minimum order amount",
  );
}

if (
  dto.couponType &&
  (!Number.isInteger(dto.couponExpiryDays ?? 0) ||
    (dto.couponExpiryDays ?? 0) < 0)
) {
  throw new BadRequestException(
    "Coupon expiry days must be a non-negative integer",
  );
}

if (dto.couponMaxDiscountAmount !== undefined && dto.couponType !== "percent") {
  throw new BadRequestException(
    "Maximum discount amount is only supported for percentage coupons",
  );
}

if (
  dto.couponType &&
  !dto.messageTemplate.includes("{{couponCode}}")
) {
  throw new BadRequestException(
    "Message template must contain {{couponCode}} when a coupon is enabled",
  );
}

    return this.prisma.customerClubRule.create({
      data: {
        couponMaxOrder: dto.couponMaxOrder,
couponMaxDiscountAmount: dto.couponMaxDiscountAmount,
        type: dto.type,
        name: dto.name,
        isActive: dto.isActive ?? true,
        delayDays: dto.delayDays,
        stepOrder: dto.stepOrder ?? 1,
        messageTemplate: dto.messageTemplate,
        couponType: dto.couponType,
        couponValue: dto.couponValue,
        couponMinOrder: dto.couponMinOrder,
        couponMaxUses: dto.couponMaxUses,
        couponExpiryDays: dto.couponExpiryDays ?? 0,
      },
    });
  }


  private async generateUniqueCouponCode(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = randomBytes(6);

    const suffix = Array.from(bytes)
      .map((byte) => alphabet[byte % alphabet.length])
      .join("");

    const code = `CC-${suffix}`;

    const existing = await tx.coupon.findUnique({
      where: { code },
      select: { id: true },
    });

    if (!existing) {
      return code;
    }
  }

  throw new BadRequestException(
    "Could not generate a unique coupon code",
  );
}



  async setRuleActive(id: number, isActive: boolean) {
    const rule = await this.prisma.customerClubRule.findUnique({
      where: { id },
    });

    if (!rule) {
      throw new NotFoundException("Customer Club rule not found");
    }

    return this.prisma.customerClubRule.update({
      where: { id },
      data: { isActive },
    });
  }
  async findCampaigns() {
    return this.prisma.customerClubCampaign.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  private normalizeManualPhone(value: string): string {
  const normalizedDigits = value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });

  let phone = normalizedDigits.trim().replace(/[\s()-]/g, "");

  if (phone.startsWith("+98")) {
    phone = `0${phone.slice(3)}`;
  } else if (phone.startsWith("0098")) {
    phone = `0${phone.slice(4)}`;
  } else if (phone.startsWith("98")) {
    phone = `0${phone.slice(2)}`;
  }

  if (!/^09\d{9}$/.test(phone)) {
    throw new BadRequestException(
      `Invalid Iranian mobile number: ${value}`,
    );
  }

  return phone;
}

 async createCampaign(dto: {
  name: string;
  messageTemplate: string;
  audienceType: string;
  audienceConfig?: Record<string, unknown>;
  manualPhones?: string[];
}) {
  if (
    dto.audienceType === "NOT_PURCHASED_SINCE" &&
    typeof dto.audienceConfig?.since !== "string"
  ) {
    throw new BadRequestException(
      "A valid since date is required for this audience",
    );
  }

  if (dto.audienceType === "NOT_PURCHASED_SINCE") {
    const since = new Date(dto.audienceConfig!.since as string);

    if (Number.isNaN(since.getTime())) {
      throw new BadRequestException("Invalid audience since date");
    }
  }

  const manualPhones = [
    ...new Set(
      (dto.manualPhones ?? []).map((phone) =>
        this.normalizeManualPhone(phone),
      ),
    ),
  ];

  const audienceConfig = {
    ...(dto.audienceConfig ?? {}),
    ...(manualPhones.length > 0 ? { manualPhones } : {}),
  };

  return this.prisma.customerClubCampaign.create({
    data: {
      name: dto.name,
      messageTemplate: dto.messageTemplate,
      audienceType: dto.audienceType,
      audienceConfig:
        Object.keys(audienceConfig).length > 0
          ? JSON.parse(JSON.stringify(audienceConfig))
          : undefined,
      status: "DRAFT",
    },
  });
}

 async previewCampaignAudience(
  campaignId: number,
) {
  const campaign = await this.prisma.customerClubCampaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new NotFoundException("Customer Club campaign not found");
  }


  const config = campaign.audienceConfig as
    | { since?: string; manualPhones?: string[] }
    | null;

  const where: any = {
    isActive: true,
    phone: { not: null },
  };

  const successfulOrder = {
    paymentStatus: "PAID" as const,
    status: { not: "CANCELLED" as const },
  };

  if (campaign.audienceType === "NO_PURCHASE") {
    where.orders = { none: successfulOrder };
  } else if (campaign.audienceType === "NOT_PURCHASED_SINCE") {
    if (!config?.since || Number.isNaN(Date.parse(config.since))) {
      throw new BadRequestException("Invalid audience since date");
    }

    where.orders = {
      none: {
        ...successfulOrder,
        createdAt: { gte: new Date(config.since) },
      },
    };
  } else if (campaign.audienceType !== "ALL_WITH_PHONE") {
    throw new BadRequestException("Unsupported campaign audience");
  }

  const users = await this.prisma.user.findMany({
    where,
    select: { id: true, name: true, phone: true, family: true },
    orderBy: { id: "asc" },
  });

  const seenPhones = new Set<string>();

  const getPhoneKey = (phone: string) => {
    try {
      return this.normalizeManualPhone(phone);
    } catch {
      return phone.trim();
    }
  };

  const customerRecipients = users
    .filter((user) => {
      if (!user.phone?.trim()) {
        return false;
      }

      try {
  this.normalizeManualPhone(user.phone);
} catch {
  return false;
}

      const key = getPhoneKey(user.phone);

      if (seenPhones.has(key)) {
        return false;
      }

      seenPhones.add(key);
      return true;
    })
    .map((user) => ({
      id: user.id,
      name: user.name,
      phone: user.phone,
      family: user.family,
      source: "CUSTOMER" as const,
    }));

  const manualRecipients = (config?.manualPhones ?? [])
    .map((phone, index) => {
      const normalizedPhone = this.normalizeManualPhone(phone);

      if (seenPhones.has(normalizedPhone)) {
        return null;
      }

      seenPhones.add(normalizedPhone);

      return {
        id: -(index + 1),
        name: "مخاطب دستی",
        phone: normalizedPhone,
        family: null,
        source: "MANUAL" as const,
      };
    })
    .filter((recipient) => recipient !== null);

  const recipients = [...customerRecipients, ...manualRecipients];


const sends = await this.prisma.customerClubSend.findMany({
  where: {
    campaignId: campaign.id,
    kind: "CAMPAIGN",
  },
  select: {
    phone: true,
    status: true,
    error: true,
    sentAt: true,
  },
  orderBy: { id: "desc" },
});

const sendsByPhone = new Map(
  sends.map((send) => [getPhoneKey(send.phone), send]),
);

const preview = recipients.map((recipient) => {
  const send = recipient.phone
  ? sendsByPhone.get(getPhoneKey(recipient.phone))
  : undefined;

  return {
    ...recipient,
    sendStatus: send?.status ?? "NOT_QUEUED",
    sendError: send?.error ?? null,
    sentAt: send?.sentAt ?? null,
  };
});


  return {
    campaignId: campaign.id,
    audienceType: campaign.audienceType,
    total: recipients.length,
    preview,
    sendsSms: true,
  };
}

  
  async previewAbandonedCartQueue(limit = 50) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        "Limit must be an integer between 1 and 100",
      );
    }

    const now = new Date();

    const [carts, rules] = await this.prisma.$transaction([
      this.prisma.customerClubCart.findMany({
        where: { status: "ACTIVE" },
        orderBy: { lastActivityAt: "asc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              phone: true,
              family: true,
              isActive: true,
            },
          },
        },
      }),
      this.prisma.customerClubRule.findMany({
        where: {
          type: "ABANDONED_CART",
          isActive: true,
        },
        orderBy: [{ stepOrder: "asc" }, { id: "asc" }],
      }),
    ]);

    const candidates: Array<{
      cartId: number;
      userId: number;
      ruleId: number;
      stepOrder: number;
      phone: string;
      message: string;
      scheduledAt: Date;
      eventKey: string;
      couponRequired: boolean;
    }> = [];

    for (const cart of carts) {
      const user = cart.user;

      if (
        !user ||
        !user.isActive ||
        !user.phone?.trim()
      ) {
        continue;
      }

      const itemCount = await this.prisma.cartItem.count({
        where: { userId: cart.userId },
      });

      if (itemCount === 0) {
        continue;
      }

      for (const rule of rules) {
        const scheduledAt = new Date(
          cart.lastActivityAt.getTime() +
            rule.delayDays * 24 * 60 * 60 * 1000,
        );

        if (scheduledAt > now) {
          continue;
        }

        const activityKey = cart.lastActivityAt.toISOString();

        const message = rule.messageTemplate
          .replace(
            /{{\s*name\s*}}/gi,
            user.name?.trim() || "دوست عزیز",
          )
          .replace(
            /{{\s*family\s*}}/gi,
            user.family?.trim() || "",
          );

        candidates.push({
          cartId: cart.id,
          userId: user.id,
          ruleId: rule.id,
          stepOrder: rule.stepOrder,
          phone: user.phone.trim(),
          message,
          scheduledAt,
          eventKey:
            `abandoned-cart:${cart.id}:activity:${activityKey}:rule:${rule.id}`,
          couponRequired: Boolean(rule.couponType),
        });
      }
    }

    const preview = candidates.slice(0, limit);

    return {
      dryRun: true,
      checkedAt: now,
      eligibleCount: candidates.length,
      returnedCount: preview.length,
      preview,
      smsSent: false,
      recordsUpdated: false,
      couponsCreated: false,
    };
  }

  async previewWinBackQueue(limit = 50) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

  const now = new Date();

  const [users, rules] = await this.prisma.$transaction([
    this.prisma.user.findMany({
      where: {
        isActive: true,
        phone: { not: null },
        orders: {
          some: {
            paymentStatus: "PAID",
            status: "DELIVERED",
            deliveredAt: { not: null },
          },
        },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        family: true,
        orders: {
          where: {
            paymentStatus: "PAID",
            status: "DELIVERED",
            deliveredAt: { not: null },
          },
          orderBy: { deliveredAt: "desc" },
          take: 1,
          select: {
            id: true,
            deliveredAt: true,
          },
        },
      },
    }),

    this.prisma.customerClubRule.findMany({
      where: {
        type: "WIN_BACK",
        isActive: true,
      },
      orderBy: [{ stepOrder: "asc" }, { delayDays: "asc" }, { id: "asc" }],
    }),
  ]);

  const candidates: Array<{
    userId: number;
    orderId: number;
    ruleId: number;
    phone: string;
    message: string;
    scheduledAt: Date;
    eventKey: string;
  }> = [];

  for (const user of users) {
    const lastOrder = user.orders[0];

    if (!lastOrder?.deliveredAt || !user.phone?.trim()) {
      continue;
    }

    for (const rule of rules) {
      const scheduledAt = new Date(
        lastOrder.deliveredAt.getTime() +
          rule.delayDays * 24 * 60 * 60 * 1000,
      );

      if (scheduledAt > now) {
        continue;
      }

      const hasNewerOrder = await this.prisma.order.findFirst({
        where: {
          userId: user.id,
          createdAt: { gt: lastOrder.deliveredAt },
        },
        select: { id: true },
      });

      if (hasNewerOrder) {
        continue;
      }

      const message = rule.messageTemplate
        .replace(
          /{{\s*name\s*}}/gi,
          user.name?.trim() || "دوست عزیز",
        )
        .replace(
          /{{\s*family\s*}}/gi,
          user.family?.trim() || "",
        );

      candidates.push({
        userId: user.id,
        orderId: lastOrder.id,
        ruleId: rule.id,
        phone: user.phone.trim(),
        message,
        scheduledAt,
        eventKey: `win-back:user:${user.id}:order:${lastOrder.id}:rule:${rule.id}`,
      });
    }
  }

  const preview = candidates.slice(0, limit);

  return {
    dryRun: true,
    checkedAt: now,
    eligibleCount: candidates.length,
    returnedCount: preview.length,
    preview,
    smsSent: false,
    recordsUpdated: false,
  };
}
  
async enqueueDueAbandonedCartReminders(limit = 100) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

  const result = await this.previewAbandonedCartQueue(limit);

  if (result.preview.length === 0) {
    return {
      dryRun: false,
      candidates: 0,
      created: 0,
      duplicatesSkipped: 0,
      couponsCreated: 0,
      smsSent: false,
    };
  }

  let created = 0;
  let duplicatesSkipped = 0;
  let couponsCreated = 0;

  for (const item of result.preview) {
    try {
      const outcome = await this.prisma.$transaction(async (tx) => {
        // Prevent duplicate coupon creation on retries.
        const existing = await tx.customerClubSend.findUnique({
          where: { eventKey: item.eventKey },
          select: { id: true },
        });

        if (existing) {
          return { created: false, couponCreated: false };
        }

        const rule = await tx.customerClubRule.findUnique({
          where: { id: item.ruleId },
        });

        if (!rule) {
          throw new NotFoundException("Customer Club rule not found");
        }

        let couponId: number | undefined;
        let message = item.message;
        let couponCreated = false;

        if (rule.couponType && rule.couponValue !== null) {
          const code = await this.generateUniqueCouponCode(tx);

            const issuedAt = new Date();

const expiresAt =
  (rule.couponExpiryDays ?? 0) > 0
    ? new Date(
        issuedAt.getTime() +
          rule.couponExpiryDays! * 24 * 60 * 60 * 1000,
      )
    : null;

          const coupon = await tx.coupon.create({
            data: {
              code,
              type:
                rule.couponType === "percent" ? "PERCENT" : "FIXED",
              value: rule.couponValue,
              minOrder: rule.couponMinOrder ?? 0,
              maxOrder: rule.couponMaxOrder,
              maxUses: rule.couponMaxUses,
              maxUsesPerUser: 1,
              maxDiscountAmount: rule.couponMaxDiscountAmount,
              startsAt: issuedAt,
              expiresAt,
              userId: item.userId,
            },
          });

          couponId = coupon.id;
          couponCreated = true;

          message = message.replace(
            /{{\s*couponCode\s*}}/gi,
            coupon.code,
          );
        }

        await tx.customerClubSend.create({
          data: {
            eventKey: item.eventKey,
            kind: "ABANDONED_CART",
            status: "PENDING",
            userId: item.userId,
            phone: item.phone,
            ruleId: item.ruleId,
            cartId: item.cartId,
            stepOrder: item.stepOrder,
            couponId,
            message,
            scheduledAt: item.scheduledAt,
          },
        });

        return { created: true, couponCreated };
      });

      if (outcome.created) {
        created++;
      }

      if (outcome.couponCreated) {
        couponsCreated++;
      }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        // The unique eventKey or coupon code was claimed concurrently.
        duplicatesSkipped++;
        continue;
      }

      throw error;
    }
  }

  return {
    dryRun: false,
    candidates: result.preview.length,
    created,
    duplicatesSkipped,
    couponsCreated,
    smsSent: false,
  };
}


async cancelInvalidPendingWinBackSends(limit = 100) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 500",
    );
  }

  const pendingSends = await this.prisma.customerClubSend.findMany({
    where: {
      kind: "WIN_BACK",
      status: "PENDING",
      sendStartedAt: null,
      userId: { not: null },
    },
    orderBy: { id: "asc" },
    take: limit,
    select: {
      id: true,
      userId: true,
      eventKey: true,
      ruleId: true,
    },
  });

  let cancelled = 0;

  for (const item of pendingSends) {
    const userId = item.userId;
if (userId === null) continue;

    const wasCancelled = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${item.userId}
        FOR UPDATE
      `;

      const send = await tx.customerClubSend.findUnique({
        where: { id: item.id },
        select: {
          userId: true,
          eventKey: true,
          ruleId: true,
          kind: true,
          status: true,
          sendStartedAt: true,
        },
      });

      if (
        !send ||
        send.kind !== "WIN_BACK" ||
        send.status !== "PENDING" ||
        send.sendStartedAt !== null ||
        send.userId !== item.userId
      ) {
        return false;
      }

      const latestOrder = await tx.order.findFirst({
        where: {
          userId: userId,
          paymentStatus: "PAID",
          status: "DELIVERED",
          deliveredAt: { not: null },
        },
        orderBy: [
          { deliveredAt: "desc" },
          { id: "desc" },
        ],
        select: {
          id: true,
          deliveredAt: true,
        },
      });

      const rule = send.ruleId !== null
  ? await tx.customerClubRule.findFirst({
      where: {
        id: send.ruleId,
        type: "WIN_BACK",
        isActive: true,
      },
      select: { id: true },
    })
  : null;

      let invalid = !latestOrder ||
        !latestOrder.deliveredAt ||
        !send.eventKey.includes(`:order:${latestOrder.id}:`) ||
        !rule;

      if (!invalid && latestOrder?.deliveredAt) {
        const newerOrder = await tx.order.findFirst({
          where: {
            userId: item.userId!,
            createdAt: { gt: latestOrder.deliveredAt },
          },
          select: { id: true },
        });

        invalid = !!newerOrder;
      }

      if (!invalid) return false;

      const result = await tx.customerClubSend.updateMany({
        where: {
          id: item.id,
          kind: "WIN_BACK",
          status: "PENDING",
          sendStartedAt: null,
        },
        data: {
          status: "CANCELLED",
          error: "Win-back message is no longer eligible",
        },
      });

      return result.count === 1;
    });

    if (wasCancelled) cancelled++;
  }

  return {
    checked: pendingSends.length,
    cancelled,
    smsSent: false,
  };
}


async enqueueDueWinBackMessages(limit = 100) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

  const result = await this.previewWinBackQueue(limit);

  if (result.preview.length === 0) {
    return {
      dryRun: false,
      candidates: 0,
      created: 0,
      duplicatesSkipped: 0,
      couponsCreated: 0,
      smsSent: false,
    };
  }

  let created = 0;
  let duplicatesSkipped = 0;
  let couponsCreated = 0;

  for (const item of result.preview) {
    try {
      const outcome = await this.prisma.$transaction(async (tx) => {
        // Prevent duplicate messages.
        const existing = await tx.customerClubSend.findUnique({
          where: { eventKey: item.eventKey },
          select: { id: true },
        });

        if (existing) {
          return { created: false, couponCreated: false };
        }

        // Serialize enqueue with order creation and send startup.
        await tx.$queryRaw`
          SELECT "id"
          FROM "User"
          WHERE "id" = ${item.userId}
          FOR UPDATE
        `;

        // Re-check the latest eligible delivered order.
        const latestOrder = await tx.order.findFirst({
          where: {
            userId: item.userId,
            paymentStatus: "PAID",
            status: "DELIVERED",
            deliveredAt: { not: null },
          },
          orderBy: [
            { deliveredAt: "desc" },
            { id: "desc" },
          ],
          select: {
            id: true,
            deliveredAt: true,
          },
        });

        if (
          !latestOrder ||
          !latestOrder.deliveredAt ||
          !item.eventKey.includes(`:order:${latestOrder.id}:`)
        ) {
          return { created: false, couponCreated: false };
        }

        // A newer order invalidates this WIN_BACK candidate.
        const newerOrder = await tx.order.findFirst({
          where: {
            userId: item.userId,
            createdAt: { gt: latestOrder.deliveredAt },
          },
          select: { id: true },
        });

        if (newerOrder) {
          return { created: false, couponCreated: false };
        }

        const rule = await tx.customerClubRule.findFirst({
          where: {
            id: item.ruleId,
            type: "WIN_BACK",
            isActive: true,
          },
        });

        if (!rule) {
          return { created: false, couponCreated: false };
        }

        let couponId: number | undefined;
        let message = item.message;
        let couponCreated = false;

        if (rule.couponType && rule.couponValue !== null) {
          const code = await this.generateUniqueCouponCode(tx);;

          const issuedAt = new Date();

          const expiresAt =
            (rule.couponExpiryDays ?? 0) > 0
              ? new Date(
                  issuedAt.getTime() +
                    rule.couponExpiryDays! * 24 * 60 * 60 * 1000,
                )
              : null;

          const coupon = await tx.coupon.create({
            data: {
              code,
              type:
                rule.couponType === "percent" ? "PERCENT" : "FIXED",
              value: rule.couponValue,
              minOrder: rule.couponMinOrder ?? 0,
              maxOrder: rule.couponMaxOrder,
              maxUses: rule.couponMaxUses,
              maxUsesPerUser: 1,
              maxDiscountAmount: rule.couponMaxDiscountAmount,
              startsAt: issuedAt,
              expiresAt,
              userId: item.userId,
            },
          });

          couponId = coupon.id;
          couponCreated = true;

          message = message.replace(
            /{{\s*couponCode\s*}}/gi,
            coupon.code,
          );
        }

        await tx.customerClubSend.create({
          data: {
            eventKey: item.eventKey,
            kind: "WIN_BACK",
            status: "PENDING",
            userId: item.userId,
            phone: item.phone,
            ruleId: item.ruleId,
            couponId,
            message,
            scheduledAt: item.scheduledAt,
          },
        });

        return { created: true, couponCreated };
      });

      if (outcome.created) {
        created++;
      }

      if (outcome.couponCreated) {
        couponsCreated++;
      } else if (!outcome.created) {
        duplicatesSkipped++;
      }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        duplicatesSkipped++;
        continue;
      }

      throw error;
    }
  }

  return {
    dryRun: false,
    candidates: result.preview.length,
    created,
    duplicatesSkipped,
    couponsCreated,
    smsSent: false,
  };
}


async previewDueSendsAtomically(limit = 50) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

  const now = new Date();

  const messages = await this.prisma.$queryRaw<
    Array<{
      id: number;
      eventKey: string;
      kind: string;
      status: string;
      phone: string;
      scheduledAt: Date | null;
      attempts: number;
      cartId: number | null;
      userId: number | null;
    }>
  >`
    SELECT
      s."id",
      s."eventKey",
      s."kind",
      s."status",
      s."phone",
      s."scheduledAt",
      s."attempts",
      s."cartId",
      s."userId"
    FROM "customer_club_sends" s
    LEFT JOIN "customer_club_carts" c
      ON c."id" = s."cartId"
    WHERE
      s."status" = 'PENDING'
      AND s."scheduledAt" IS NOT NULL
      AND s."scheduledAt" <= ${now}
      AND (
        s."kind" <> 'ABANDONED_CART'
        OR c."status" = 'ACTIVE'
      )
    ORDER BY s."scheduledAt" ASC, s."id" ASC
    LIMIT ${limit}
  `;

  return {
    dryRun: true,
    checkedAt: now,
    count: messages.length,
    messages,
    smsSent: false,
    recordsUpdated: false,
  };
}

async claimDueSends(limit = 50) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

const claimToken = randomUUID();
const now = new Date();
const claimExpiredBefore = new Date(now.getTime() - 5 * 60 * 1000);

  const messages = await this.prisma.$transaction(async (tx) => {
    return tx.$queryRaw<
      Array<{
        id: number;
        eventKey: string;
        kind: string;
        phone: string;
        message: string;
        scheduledAt: Date | null;
        attempts: number;
        cartId: number | null;
        userId: number | null;
      }>
    >`
      WITH candidates AS (
        SELECT s."id"
        FROM "customer_club_sends" s
        LEFT JOIN "customer_club_carts" c
          ON c."id" = s."cartId"
        WHERE
  s."status" = 'PENDING'
  AND s."scheduledAt" IS NOT NULL
  AND s."scheduledAt" <= ${now}
  AND s."attempts" < 3
  AND s."sendStartedAt" IS NULL
AND (
  s."claimedAt" IS NULL
  OR s."claimedAt" <= ${claimExpiredBefore}
)
AND (
  s."kind" <> 'ABANDONED_CART'
  OR c."status" = 'ACTIVE'
)
AND (
  s."kind" <> 'WIN_BACK'
  OR (
    s."userId" IS NOT NULL
    AND EXISTS (
  SELECT 1
  FROM "Order" o
  WHERE
    o."userId" = s."userId"
    AND o."paymentStatus" = 'PAID'
    AND o."status" = 'DELIVERED'
    AND o."deliveredAt" IS NOT NULL
    AND s."eventKey" LIKE
      '%:order:' || o."id"::text || ':%'
    AND NOT EXISTS (
      SELECT 1
      FROM "Order" newer
      WHERE
        newer."userId" = s."userId"
        AND (
          newer."createdAt" > o."deliveredAt"
          OR (
            newer."paymentStatus" = 'PAID'
            AND newer."status" = 'DELIVERED'
            AND newer."deliveredAt" IS NOT NULL
            AND (
              newer."deliveredAt" > o."deliveredAt"
              OR (
                newer."deliveredAt" = o."deliveredAt"
                AND newer."id" > o."id"
              )
            )
          )
        )
    )
)
  )
)
        ORDER BY s."scheduledAt" ASC, s."id" ASC
        LIMIT ${limit}
        FOR UPDATE OF s SKIP LOCKED
      )
      UPDATE "customer_club_sends" AS s
      SET
        "claimedAt" = ${now},
        "claimToken" = ${claimToken},
        
        "updatedAt" = ${now}
      FROM candidates
      WHERE s."id" = candidates."id"
        AND s."status" = 'PENDING'
      RETURNING
        s."id",
        s."eventKey",
        s."kind",
        s."phone",
        s."message",
        s."scheduledAt",
        s."attempts",
        s."cartId",
        s."userId"
    `;
  });

  return {
    claimed: messages.length,
    claimToken,
    messages,
    smsSent: false,
  };
}





async releaseClaim(id: number, claimToken: string) {
  if (!Number.isInteger(id) || id < 1 || !claimToken.trim()) {
    throw new BadRequestException("Invalid claim id or token");
  }

  const result = await this.prisma.customerClubSend.updateMany({
    where: {
      id,
      status: "PENDING",
      claimToken,
      sendStartedAt: null,
    },
    data: {
      claimedAt: null,
      claimToken: null,
      error: "Claim released without sending SMS",
    },
  });

  return {
    released: result.count === 1,
    smsSent: false,
  };
}



async beginClaimedSend(id: number, claimToken: string) {
  if (!Number.isInteger(id) || id < 1 || !claimToken.trim()) {
    throw new BadRequestException("Invalid claim arguments");
  }

  const now = new Date();

  return this.prisma.$transaction(async (tx) => {
    // Read the send first to identify its type and user.
    const initialSend = await tx.customerClubSend.findUnique({
      where: { id },
      select: {
        kind: true,
        userId: true,
      },
    });

    if (!initialSend) {
      return { started: false, attempts: null, smsSent: false };
    }

    // Serialize WIN_BACK startup with order creation.
    if (initialSend.kind === "WIN_BACK") {
      if (!initialSend.userId) {
        return { started: false, attempts: null, smsSent: false };
      }

      await tx.$queryRaw`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${initialSend.userId}
        FOR UPDATE
      `;

      // Re-check the send after acquiring the user lock.
      const send = await tx.customerClubSend.findUnique({
  where: { id },
  select: {
    eventKey: true,
    kind: true,
    userId: true,
    ruleId: true,
    status: true,
    claimToken: true,
    attempts: true,
    sendStartedAt: true,
  },
});

      if (
        !send ||
        send.kind !== "WIN_BACK" ||
        send.userId !== initialSend.userId ||
        send.status !== "PENDING" ||
        send.claimToken !== claimToken ||
        send.attempts >= 3 ||
        send.sendStartedAt !== null
      ) {
        return { started: false, attempts: null, smsSent: false };
      }
if (send.ruleId === null) {
  return { started: false, attempts: null, smsSent: false };
}
      const activeRule = await tx.customerClubRule.findFirst({
  where: {
    id: send.ruleId,
    type: "WIN_BACK",
    isActive: true,
  },
  select: { id: true },
});

if (!activeRule) {
  return { started: false, attempts: null, smsSent: false };
}

      // Find the user's latest eligible delivered order.
      const latestOrder = await tx.order.findFirst({
        where: {
          userId: send.userId,
          paymentStatus: "PAID",
          status: "DELIVERED",
          deliveredAt: { not: null },
        },
        orderBy: [
          { deliveredAt: "desc" },
          { id: "desc" },
        ],
        select: {
          id: true,
          deliveredAt: true,
        },
      });

      if (
        !latestOrder ||
        !latestOrder.deliveredAt ||
        !send.eventKey.includes(`:order:${latestOrder.id}:`)
      ) {
        return { started: false, attempts: null, smsSent: false };
      }

      // Any order created after delivery invalidates this WIN_BACK.
      const newerOrder = await tx.order.findFirst({
        where: {
          userId: send.userId,
          createdAt: { gt: latestOrder.deliveredAt },
        },
        select: { id: true },
      });

      if (newerOrder) {
        return { started: false, attempts: null, smsSent: false };
      }
    }

    const result = await tx.customerClubSend.updateMany({
      where: {
        id,
        status: "PENDING",
        claimToken,
        attempts: { lt: 3 },
        sendStartedAt: null,
      },
      data: {
        attempts: { increment: 1 },
        sendStartedAt: now,
      },
    });

    if (result.count !== 1) {
      return { started: false, attempts: null, smsSent: false };
    }

    const updatedSend = await tx.customerClubSend.findUnique({
      where: { id },
      select: { attempts: true },
    });

    return {
      started: true,
      attempts: updatedSend?.attempts ?? null,
      smsSent: false,
    };
  });
}



async finalizeClaim(
  id: number,
  claimToken: string,
  outcome: "SENT" | "FAILED" | "UNKNOWN",
  error?: string,
) {
  if (
    !Number.isInteger(id) ||
    id < 1 ||
    !claimToken.trim() ||
    !["SENT", "FAILED", "UNKNOWN"].includes(outcome)
  ) {
    throw new BadRequestException("Invalid claim finalization arguments");
  }

  const now = new Date();

  const result = await this.prisma.customerClubSend.updateMany({
    where: {
      id,
      status: "PENDING",
      claimToken,
    },
    data: {
  status: outcome,
  sentAt: outcome === "SENT" ? now : null,
  claimedAt: null,
  claimToken: null,
  error:
    outcome === "SENT"
      ? null
      : outcome === "UNKNOWN"
        ? (error ?? "SMS delivery status is unknown; automatic retry is disabled")
        : (error ?? "SMS delivery failed"),
},
  });

  return {
    finalized: result.count === 1,
    status: result.count === 1 ? outcome : null,
    smsSent: false,
  };
}



async previewDueSends(limit = 50) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new BadRequestException(
      "Limit must be an integer between 1 and 100",
    );
  }

  const now = new Date();

  const messages = await this.prisma.customerClubSend.findMany({
    where: {
      status: "PENDING",
      sendStartedAt: null,
      scheduledAt: {
        lte: now,
        not: null,
      },
      OR: [
        { kind: { not: "ABANDONED_CART" } },
        {
          kind: "ABANDONED_CART",
          cart: {
            is: { status: "ACTIVE" },
          },
        },
      ],
    },
    orderBy: [
      { scheduledAt: "asc" },
      { id: "asc" },
    ],
    take: limit,
    select: {
      id: true,
      eventKey: true,
      kind: true,
      phone: true,
      status: true,
      scheduledAt: true,
      attempts: true,
      cartId: true,
      campaignId: true,
      ruleId: true,
      userId: true,
    },
  });

  const validMessages: typeof messages = [];

  for (const message of messages) {
    if (message.kind !== "WIN_BACK") {
      validMessages.push(message);
      continue;
    }

    if (!message.userId) {
      continue;
    }

    const latestOrder = await this.prisma.order.findFirst({
      where: {
        userId: message.userId,
        paymentStatus: "PAID",
        status: "DELIVERED",
        deliveredAt: { not: null },
      },
      orderBy: [
        { deliveredAt: "desc" },
        { id: "desc" },
      ],
      select: {
        id: true,
        deliveredAt: true,
      },
    });

    if (
      !latestOrder?.deliveredAt ||
      !message.eventKey.includes(`:order:${latestOrder.id}:`)
    ) {
      continue;
    }

    const newerOrder = await this.prisma.order.findFirst({
      where: {
        userId: message.userId,
        createdAt: { gt: latestOrder.deliveredAt },
      },
      select: { id: true },
    });

    if (!newerOrder) {
      validMessages.push(message);
    }
  }

  return {
    dryRun: true,
    checkedAt: now,
    count: validMessages.length,
    messages: validMessages,
    smsSent: false,
    recordsUpdated: false,
  };
}

}
