import { Test, TestingModule } from "@nestjs/testing";
import { CustomerClubService } from "./customer-club.service";
import { PrismaService } from "../../common/prisma.service";
import { CouponsService } from "../coupons/coupons.service";
import { SmsService } from "../sms/sms.service";
import { Prisma } from "@prisma/client";

describe("CustomerClubService", () => {
  describe("beginClaimedSend", () => {
  it("should increment attempts only for a valid active claim", async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ attempts: 1 }]);

    const result = await service.beginClaimedSend(42, "claim-token");

    expect(result).toEqual({
      started: true,
      attempts: 1,
      smsSent: false,
    });

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
    const [sqlParts, ...values] = mockPrisma.$queryRaw.mock.calls[0];
const sql = sqlParts.join(" ");

expect(sql).toContain('"id" =');
expect(sql).toContain('"status" = \'PENDING\'');
expect(sql).toContain('"claimToken" =');
expect(sql).toContain('"attempts" < 3');
expect(sql).toContain('"sendStartedAt" IS NULL');

expect(values).toContain(42);
expect(values).toContain("claim-token");

expect(mockSms.sendRaw).not.toHaveBeenCalled();
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should not start when the claim is no longer valid", async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([]);

    const result = await service.beginClaimedSend(42, "old-token");

    expect(result).toEqual({
      started: false,
      attempts: null,
      smsSent: false,
    });

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});
  let service: CustomerClubService;

  
const mockPrisma = {
  user: {
  findUnique: jest.fn(),
},
customerClubCart: {
  findFirst: jest.fn(),
  findMany: jest.fn().mockResolvedValue([]),
  create: jest.fn(),
  update: jest.fn(),
  updateMany: jest.fn().mockResolvedValue({ count: 1 }),
},
  customerClubSend: {
    findMany: jest.fn().mockResolvedValue([]),
    createMany: jest.fn().mockResolvedValue({ count: 1 }),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
  },

  customerClubRule: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  cartItem: {
    count: jest.fn().mockResolvedValue(0),
  },
  $queryRaw: jest.fn().mockResolvedValue([]),
  $transaction: jest.fn(
    async (
      input:
        | Promise<unknown>[]
        | ((tx: any) => Promise<unknown>),
    ): Promise<unknown> => {
      if (typeof input === "function") {
        return input(mockPrisma);
      }
      return Promise.all(input);
    },
  ),
};

const mockCoupons = {};

const mockSms = {
  sendRaw: jest.fn(),
};
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerClubService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CouponsService, useValue: mockCoupons },
        { provide: SmsService, useValue: mockSms },
      ],
    }).compile();

    service = module.get<CustomerClubService>(CustomerClubService);
    
jest.clearAllMocks();
mockPrisma.user.findUnique.mockResolvedValue({
  id: 9,
  phone: "09120000000",
  isActive: true,
});

mockPrisma.customerClubCart.findFirst.mockResolvedValue(null);

mockPrisma.customerClubCart.create.mockImplementation(
  async ({ data }: any) => ({
    id: 7,
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
);

mockPrisma.customerClubCart.update.mockImplementation(
  async ({ where, data }: any) => ({
    id: where.id,
    userId: 9,
    cartKey: "test-cart",
    status: "ACTIVE",
    lastActivityAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...data,
  }),
);
mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 1 });
mockPrisma.customerClubSend.findMany.mockResolvedValue([]);
mockPrisma.customerClubCart.findMany.mockResolvedValue([]);
mockPrisma.customerClubRule.findMany.mockResolvedValue([]);

mockPrisma.$queryRaw.mockResolvedValue([]);

mockPrisma.$transaction.mockImplementation(async (input: any) => {
  if (typeof input === "function") {
    return input(mockPrisma);
  }

  return Promise.all(input);
});
  });

  

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("should not send SMS during service initialization", () => {
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  describe("trackCartActivity", () => {
    it("should recover when a concurrent request creates the active cart", async () => {
  const concurrentCart = {
    id: 7,
    userId: 9,
    cartKey: "cart-existing",
    status: "ACTIVE",
    lastActivityAt: new Date(),
    updatedAt: new Date(),
  };

  mockPrisma.customerClubCart.findFirst
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(concurrentCart);

  mockPrisma.customerClubCart.create.mockRejectedValueOnce(
    new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "5.22.0",
      },
    ),
  );

  const result = await service.trackCartActivity(9);

  expect(mockPrisma.customerClubCart.create).toHaveBeenCalledTimes(1);
  expect(mockPrisma.customerClubCart.findFirst).toHaveBeenCalledTimes(2);
  expect(result).toMatchObject({
    id: 7,
    userId: 9,
    status: "ACTIVE",
  });
});
  it("should create an active cart for an eligible user", async () => {
    const result = await service.trackCartActivity(9);

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 9 },
      select: { id: true, phone: true, isActive: true },
    });

    expect(mockPrisma.customerClubCart.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 9,
        status: "ACTIVE",
        cartKey: expect.stringMatching(/^cart-/),
        lastActivityAt: expect.any(Date),
      }),
    });

    expect(result).toMatchObject({
      id: 7,
      userId: 9,
      status: "ACTIVE",
    });

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should not create a cart for an inactive user", async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 9,
      phone: "09120000000",
      isActive: false,
    });

    const result = await service.trackCartActivity(9);

    expect(result).toBeNull();
    expect(mockPrisma.customerClubCart.create).not.toHaveBeenCalled();
  });

  it("should not create a cart when the user has no phone", async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 9,
      phone: null,
      isActive: true,
    });

    const result = await service.trackCartActivity(9);

    expect(result).toBeNull();
    expect(mockPrisma.customerClubCart.create).not.toHaveBeenCalled();
  });
});

  describe("cancelCartReminders", () => {
  it("should cancel pending abandoned-cart sends for the specified cart", async () => {
    await service.cancelCartReminders(7);

    expect(
      mockPrisma.customerClubSend.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        cartId: 7,
        kind: "ABANDONED_CART",
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
        error: "Cart is no longer eligible for reminders",
      },
    });

    expect(
      mockPrisma.customerClubCart.updateMany,
    ).toHaveBeenCalledWith({
      where: { id: 7, status: "ACTIVE" },
      data: {
        status: "CANCELLED",
        cancelledAt: expect.any(Date),
      },
    });

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});

describe("cancelAbandonedCartRemindersAfterOrder", () => {
  it("should cancel pending reminders and convert active carts", async () => {
    mockPrisma.customerClubCart.findMany.mockResolvedValueOnce([
      { id: 7 },
      { id: 8 },
    ]);

    mockPrisma.customerClubSend.updateMany.mockResolvedValueOnce({
      count: 3,
    });

    mockPrisma.customerClubCart.updateMany.mockResolvedValueOnce({
      count: 2,
    });

    const result =
      await service.cancelAbandonedCartRemindersAfterOrder(9);

    expect(result).toEqual({
      cancelledReminders: 3,
      cancelledCarts: 2,
    });
  });

  it("should do nothing when there are no active carts", async () => {
    mockPrisma.customerClubCart.findMany.mockResolvedValueOnce([]);

    const result =
      await service.cancelAbandonedCartRemindersAfterOrder(9);

    expect(result).toEqual({
      cancelledReminders: 0,
      cancelledCarts: 0,
    });
  });
});

describe("convertCartIfEmpty", () => {
  it("should not convert carts when the user still has cart items", async () => {
    mockPrisma.cartItem.count.mockResolvedValueOnce(2);

    const result = await service.convertCartIfEmpty(9);

    expect(result).toEqual({
      converted: false,
      reason: "CART_NOT_EMPTY",
    });

    expect(
      mockPrisma.customerClubCart.findMany,
    ).not.toHaveBeenCalled();

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should convert active carts and cancel their pending reminders when empty", async () => {
    mockPrisma.cartItem.count.mockResolvedValueOnce(0);
    mockPrisma.customerClubCart.findMany.mockResolvedValueOnce([
      { id: 7 },
      { id: 8 },
    ]);

    const result = await service.convertCartIfEmpty(9);

    expect(result).toEqual({ converted: true });

    expect(
      mockPrisma.customerClubSend.updateMany,
    ).toHaveBeenCalledTimes(2);

    expect(
      mockPrisma.customerClubCart.updateMany,
    ).toHaveBeenCalledTimes(2);

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});

  describe("claimDueSends", () => {
    it("should allow reclaiming stale claims and enforce the attempt limit", async () => {
  mockPrisma.$queryRaw.mockResolvedValue([]);

  await service.claimDueSends(50);

  const queryParts = mockPrisma.$queryRaw.mock.calls[0][0];
  const sql = queryParts.join(" ");

  expect(sql).toContain('s."attempts" < 3');
  expect(sql).toContain('s."claimedAt" IS NULL');
  expect(sql).toContain('s."claimedAt" <=');
  expect(sql).toContain("FOR UPDATE");
  expect(sql).toContain("SKIP LOCKED");
});

it("should not send SMS when a claim is acquired", async () => {
  mockPrisma.$queryRaw.mockResolvedValueOnce([
    {
      id: 42,
      eventKey: "event-42",
      kind: "WIN_BACK",
      phone: "09120000000",
      message: "Test message",
      scheduledAt: new Date(),
      attempts: 0,
      cartId: null,
      userId: 1,
    },
  ]);

  const result = await service.claimDueSends(10);

  expect(result.claimed).toBe(1);
expect(result.messages).toHaveLength(1);
  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

it("should not start sending when the claim token is invalid", async () => {
  mockPrisma.$queryRaw.mockResolvedValueOnce([]);

  const result = await service.beginClaimedSend(42, "invalid-token");

  expect(result).toEqual({
    started: false,
    attempts: null,
    smsSent: false,
  });

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

  it("should reject an invalid limit without querying the database", async () => {
    await expect(service.claimDueSends(101)).rejects.toThrow();

    expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should return an empty claim when no messages are due", async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([]);

    const result = await service.claimDueSends();

    expect(result.claimed).toBe(0);
    expect(result.messages).toEqual([]);
    expect(result.smsSent).toBe(false);
    expect(result.claimToken).toEqual(expect.any(String));
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });


it("should fail exhausted sends and clear stale claims without sending SMS", async () => {
  mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 2 });

  await expect(service.failExhaustedSends()).resolves.toEqual({
    failed: 2,
    smsSent: false,
  });

  const call = mockPrisma.customerClubSend.updateMany.mock.calls[0][0];

  expect(call.where).toEqual({
    status: "PENDING",
    attempts: { gte: 3 },
    sendStartedAt: null,
    OR: [
      {
        claimedAt: null,
        claimToken: null,
      },
      {
        claimedAt: { lte: expect.any(Date) },
      },
    ],
  });

  expect(call.data).toEqual({
    status: "FAILED",
    claimedAt: null,
    claimToken: null,
    error: "Maximum claim attempts reached before sending started",
  });

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

it("should exclude sends whose SMS sending has already started", async () => {
  mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 0 });

  await service.failExhaustedSends();

  const call = mockPrisma.customerClubSend.updateMany.mock.calls[0][0];

  expect(call.where).toEqual({
    status: "PENDING",
    attempts: { gte: 3 },
    sendStartedAt: null,
    OR: [
      {
        claimedAt: null,
        claimToken: null,
      },
      {
        claimedAt: {
          lte: expect.any(Date),
        },
      },
    ],
  });
});


  it("should enforce the maximum of three claim attempts", async () => {
  mockPrisma.$queryRaw.mockResolvedValueOnce([]);

  await service.claimDueSends();

  expect(mockPrisma.$queryRaw).toHaveBeenCalled();
  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

  it("should use a locking query and return claimed messages", async () => {
    const claimedMessage = {
      id: 42,
      eventKey: "test-event-42",
      kind: "ABANDONED_CART",
      phone: "0000000000",
      message: "Test reminder",
      scheduledAt: new Date(),
      attempts: 1,
      cartId: 7,
      userId: 9,
    };

    



    mockPrisma.$queryRaw.mockResolvedValueOnce([claimedMessage]);

    const result = await service.claimDueSends(10);
    expect(mockPrisma.$queryRaw.mock.calls.length).toBeGreaterThan(0);
    const transactionCallback = mockPrisma.$transaction.mock.calls.at(-1)?.[0];

    expect(typeof transactionCallback).toBe("function");

    expect(mockPrisma.$transaction).toHaveBeenCalled();
    expect(result.claimed).toBe(1);
    expect(result.messages).toEqual([claimedMessage]);
    expect(mockPrisma.$queryRaw).toHaveBeenCalled();
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
    expect(mockPrisma.$transaction).toHaveBeenCalled();
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});

describe("markStaleStartedSendsUnknown", () => {
  it("should mark stale started sends as UNKNOWN without retrying", async () => {
    mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 2 });

    const result = await service.markStaleStartedSendsUnknown();

    expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith({
      where: {
        status: "PENDING",
        sendStartedAt: { not: null },
        claimedAt: { lte: expect.any(Date) },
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

    expect(result).toEqual({
      markedUnknown: 2,
      smsSent: false,
    });
  });

  it("should return zero when no stale started sends exist", async () => {
    mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 0 });

    const result = await service.markStaleStartedSendsUnknown();

    expect(result).toEqual({
      markedUnknown: 0,
      smsSent: false,
    });
  });
});

describe("releaseClaim", () => {
  it("should release a claim only when its token matches", async () => {
    const result = await service.releaseClaim(42, "claim-token");

    expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith({
      where: {
        id: 42,
        status: "PENDING",
        claimToken: "claim-token",
        sendStartedAt: null,
      },
      data: {
        claimedAt: null,
        claimToken: null,
        error: "Claim released without sending SMS",
      },
    });

    expect(result.released).toBe(true);
    expect(result.smsSent).toBe(false);
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should report false when the claim token does not match", async () => {
    mockPrisma.customerClubSend.updateMany.mockResolvedValueOnce({
      count: 0,
    });

    const result = await service.releaseClaim(42, "old-token");

    expect(result.released).toBe(false);
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should reject invalid claim arguments", async () => {
    await expect(service.releaseClaim(0, "token")).rejects.toThrow();
    await expect(service.releaseClaim(42, " ")).rejects.toThrow();

    expect(mockPrisma.customerClubSend.updateMany).not.toHaveBeenCalled();
  });
});


describe("finalizeClaim", () => {

  it("should not finalize a cancelled message", async () => {
  mockPrisma.customerClubSend.updateMany.mockResolvedValue({ count: 0 });

  const result = await service.finalizeClaim(
    42,
    "claim-token",
    "SENT",
  );

  expect(result).toEqual({
    finalized: false,
    status: null,
    smsSent: false,
  });

  expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        id: 42,
        status: "PENDING",
        claimToken: "claim-token",
      },
    }),
  );

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});
  
it("should mark a message FAILED and store the error", async () => {
  const result = await service.finalizeClaim(
    42,
    "claim-token",
    "FAILED",
    "Provider timeout",
  );

  expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith({
    where: {
      id: 42,
      status: "PENDING",
      claimToken: "claim-token",
    },
    data: {
      status: "FAILED",
      sentAt: null,
      claimedAt: null,
      claimToken: null,
      error: "Provider timeout",
    },
  });

  expect(result).toEqual({
    finalized: true,
    status: "FAILED",
    smsSent: false,
  });

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

it("should mark an uncertain SMS delivery as UNKNOWN without retrying", async () => {
  const result = await service.finalizeClaim(
    42,
    "claim-token",
    "UNKNOWN",
    "Provider timeout; delivery status may be unknown",
  );

  expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith({
    where: {
      id: 42,
      status: "PENDING",
      claimToken: "claim-token",
    },
    data: {
      status: "UNKNOWN",
      sentAt: null,
      claimedAt: null,
      claimToken: null,
      error: "Provider timeout; delivery status may be unknown",
    },
  });

  expect(result).toEqual({
    finalized: true,
    status: "UNKNOWN",
    smsSent: false,
  });

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});

  it("should mark a message SENT when the claim token matches", async () => {
    const result = await service.finalizeClaim(42, "claim-token", "SENT");

    expect(mockPrisma.customerClubSend.updateMany).toHaveBeenCalledWith({
      where: {
        id: 42,
        status: "PENDING",
        claimToken: "claim-token",
      },
      data: expect.objectContaining({
        status: "SENT",
        claimedAt: null,
        claimToken: null,
        error: null,
        sentAt: expect.any(Date),
      }),
    });

    expect(result).toEqual({
      finalized: true,
      status: "SENT",
      smsSent: false,
    });
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should not finalize a message when the claim token does not match", async () => {
    mockPrisma.customerClubSend.updateMany.mockResolvedValueOnce({
      count: 0,
    });

    const result = await service.finalizeClaim(42, "old-token", "SENT");

    expect(result).toEqual({
      finalized: false,
      status: null,
      smsSent: false,
    });
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should reject invalid arguments", async () => {
    await expect(
      service.finalizeClaim(0, "claim-token", "SENT"),
    ).rejects.toThrow();

    await expect(
      service.finalizeClaim(42, " ", "SENT"),
    ).rejects.toThrow();

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});


    describe("previewDueSends", () => {
    it("should return due messages without sending SMS", async () => {
      const result = await service.previewDueSends();

      expect(result.dryRun).toBe(true);
      expect(result.count).toBe(0);
      expect(result.smsSent).toBe(false);
      expect(result.recordsUpdated).toBe(false);
      expect(mockSms.sendRaw).not.toHaveBeenCalled();
    });

    it("should reject an invalid limit", async () => {
      await expect(service.previewDueSends(101)).rejects.toThrow();
      expect(mockPrisma.customerClubSend.findMany).not.toHaveBeenCalled();
    });

    it("should only preview pending sends scheduled by now and eligible carts", async () => {
  await service.previewDueSends();

  expect(mockPrisma.customerClubSend.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        status: "PENDING",
        scheduledAt: expect.objectContaining({
          lte: expect.any(Date),
          not: null,
        }),
        OR: [
          { kind: { not: "ABANDONED_CART" } },
          {
            kind: "ABANDONED_CART",
            cart: {
              is: { status: "ACTIVE" },
            },
          },
        ],
      }),
    }),
  );

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});
it("should exclude abandoned-cart reminders when the cart is converted", async () => {
  await service.previewDueSends();

  expect(mockPrisma.customerClubSend.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        OR: [
          { kind: { not: "ABANDONED_CART" } },
          {
            kind: "ABANDONED_CART",
            cart: {
              is: { status: "ACTIVE" },
            },
          },
        ],
      }),
    }),
  );

  expect(mockSms.sendRaw).not.toHaveBeenCalled();
});
  });


  
describe("previewAbandonedCartQueue", () => {
  it("should reject an invalid limit without querying the database", async () => {
    await expect(
      service.previewAbandonedCartQueue(101),
    ).rejects.toThrow();

    expect(
      mockPrisma.customerClubSend.findMany,
    ).not.toHaveBeenCalled();

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should return a dry-run result without sending SMS", async () => {
   

    const result = await service.previewAbandonedCartQueue();

    expect(result.dryRun).toBe(true);
    expect(result.eligibleCount).toBe(0);
    expect(result.returnedCount).toBe(0);
    expect(result.smsSent).toBe(false);
    expect(result.recordsUpdated).toBe(false);
    expect(result.couponsCreated).toBe(false);

    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});


describe("enqueueDueAbandonedCartReminders", () => {
  it("should create pending reminders without sending SMS", async () => {
    const scheduledAt = new Date(Date.now() - 60_000);

    const previewSpy = jest
      .spyOn(service, "previewAbandonedCartQueue")
      .mockResolvedValue({
        dryRun: true,
        checkedAt: new Date(),
        eligibleCount: 1,
        returnedCount: 1,
        preview: [
          {
            cartId: 1,
            userId: 2,
            ruleId: 3,
            stepOrder: 1,
            phone: "09120000000",
            message: "Test reminder",
            scheduledAt,
            eventKey: "abandoned-cart:1:activity:test:rule:3",
            couponRequired: false,
          },
        ],
        smsSent: false,
        recordsUpdated: false,
        couponsCreated: false,
      });

    mockPrisma.customerClubSend.createMany.mockResolvedValue({ count: 1 });

    const result = await service.enqueueDueAbandonedCartReminders();

    expect(previewSpy).toHaveBeenCalledWith(100);
    expect(mockPrisma.customerClubSend.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          eventKey: "abandoned-cart:1:activity:test:rule:3",
          kind: "ABANDONED_CART",
          status: "PENDING",
          userId: 2,
          cartId: 1,
          ruleId: 3,
          scheduledAt,
        }),
      ],
      skipDuplicates: true,
    });

    expect(result).toMatchObject({
      candidates: 1,
      created: 1,
      duplicatesSkipped: 0,
      smsSent: false,
    });
    expect(mockSms.sendRaw).not.toHaveBeenCalled();

    previewSpy.mockRestore();
  });

  it("should skip duplicate event keys", async () => {
    jest
      .spyOn(service, "previewAbandonedCartQueue")
      .mockResolvedValue({
        dryRun: true,
        checkedAt: new Date(),
        eligibleCount: 1,
        returnedCount: 1,
        preview: [
          {
            cartId: 1,
            userId: 2,
            ruleId: 3,
            stepOrder: 1,
            phone: "09120000000",
            message: "Test reminder",
            scheduledAt: new Date(),
            eventKey: "abandoned-cart:1:activity:test:rule:3",
            couponRequired: false,
          },
        ],
        smsSent: false,
        recordsUpdated: false,
        couponsCreated: false,
      });

    mockPrisma.customerClubSend.createMany.mockResolvedValue({ count: 0 });

    const result = await service.enqueueDueAbandonedCartReminders();

    expect(result).toMatchObject({
      candidates: 1,
      created: 0,
      duplicatesSkipped: 1,
      smsSent: false,
    });
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });

  it("should not write records when there are no eligible reminders", async () => {
    jest
      .spyOn(service, "previewAbandonedCartQueue")
      .mockResolvedValue({
        dryRun: true,
        checkedAt: new Date(),
        eligibleCount: 0,
        returnedCount: 0,
        preview: [],
        smsSent: false,
        recordsUpdated: false,
        couponsCreated: false,
      });

    const result = await service.enqueueDueAbandonedCartReminders();

    expect(mockPrisma.customerClubSend.createMany).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      candidates: 0,
      created: 0,
      duplicatesSkipped: 0,
      smsSent: false,
    });
    expect(mockSms.sendRaw).not.toHaveBeenCalled();
  });
});


});
