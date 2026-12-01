import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CustomerClubService } from "../customer-club/customer-club.service";
import { calculateProductPrice } from "@atlas-shop/shared-types";

@Injectable()
export class CartService {
  constructor(
    private prisma: PrismaService,
    private readonly customerClubService: CustomerClubService,
  ) {}

  private getAccountingPricing(product: {
    accountingPrice: any;
    accountingTaxPercent: any;
    discountPercent: any;
    discountStartAt: Date | null;
    discountEndAt: Date | null;
  }) {
    try {
      return calculateProductPrice(product);
    } catch (error) {
      if (error instanceof Error) {
        throw new BadRequestException(error.message);
      }

      throw new BadRequestException("Unable to calculate product price");
    }
  }

  private getVariant(
    variantMap: Map<number, unknown>,
    variantId: number | null,
  ):
    | {
        id: number;
        name: string;
        price: any;
        stock: number;
        images: unknown;
      }
    | undefined {
    return variantId != null && variantId > 0
      ? (variantMap.get(variantId) as
          | {
              id: number;
              name: string;
              price: any;
              stock: number;
              images: unknown;
            }
          | undefined)
      : undefined;
  }

  async findAll(userId: number) {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: {
        product: {
          select: {
            accountingPrice: true,
            accountingTaxPercent: true,
            discountPercent: true,
            id: true,
            title: true,
            slug: true,
            price: true,
            salePrice: true,
            discountStartAt: true,
            discountEndAt: true,
            stock: true,
            minOrderQty: true,
            maxOrderQty: true,
            images: true,
            isActive: true,
            status: true,
            weight: true,
          },
        },
      },
    });

    const variantIds = [
      ...new Set(
        items
          .filter((i) => i.variantId != null && i.variantId > 0)
          .map((i) => i.variantId as number),
      ),
    ];
    const variants =
      variantIds.length > 0
        ? await this.prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              images: true,
            },
          })
        : [];
    const variantMap = new Map<number, unknown>(variants.map((v) => [v.id, v]));

    const now = new Date();

    return items.map((item) => {
      const images = Array.isArray(item.product.images)
        ? (item.product.images as unknown as string[])
        : [];
      const variant = this.getVariant(variantMap, item.variantId);

      const variantImages: string[] = [];
      if (Array.isArray(variant?.images)) {
        variantImages.push(...(variant.images as unknown as string[]));
      }

      const accountingPricing = this.getAccountingPricing(item.product);

      const finalPrice = variant?.price ?? accountingPricing.finalPrice;

      const couponBasePrice =
        variant?.price != null
          ? Number(variant.price)
          : accountingPricing.taxableAmount;

      const taxPercent = Number(item.product.accountingTaxPercent);

      return {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId || undefined,
        variantName: variant?.name ?? null,
        title: item.product.title,
        price: finalPrice,
        image: variantImages[0] ?? images[0] ?? null,
        quantity: item.quantity,
        stock: variant?.stock ?? item.product.stock,
        slug: item.product.slug,
        isActive: item.product.isActive,
        minOrderQty: item.product.minOrderQty,
        maxOrderQty: item.product.maxOrderQty,
        weight: item.product.weight ?? 0,
        couponBasePrice,
        taxPercent,
      };
    });
  }

  async add(userId: number, productId: number, variantId = 0, quantity = 1) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId, isActive: true },
    });
    if (!product) throw new NotFoundException("Product not found");
    if (product.status === "OUT_OF_STOCK")
      throw new BadRequestException("Product is out of stock");

    let variantStock = product.stock;
    const variantMaxOrderQty = product.maxOrderQty;

    if (variantId) {
      const variant = await this.prisma.productVariant.findUnique({
        where: { id: variantId },
      });
      if (!variant || !variant.isActive)
        throw new NotFoundException("Variant not found");
      variantStock = variant.stock;
    }

    const minQty = product.minOrderQty;
    const maxQty = variantId
      ? variantMaxOrderQty || variantStock || 99
      : product.maxOrderQty || product.stock || 99;

    const clampedQty = Math.max(minQty, Math.min(quantity, maxQty));

    const existing = await this.prisma.cartItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });

    const newQty = existing ? existing.quantity + clampedQty : clampedQty;

    if (newQty > variantStock) {
      throw new BadRequestException(
        `Only ${variantStock} items available in stock. You already have ${existing?.quantity || 0} in cart.`,
      );
    }

    if (newQty < minQty) {
      throw new BadRequestException(`Minimum order quantity is ${minQty}`);
    }

    if (existing) {
      const updated = await this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(newQty, 99) },
      });

      await this.customerClubService.trackCartActivity(userId);
      return updated;
    }

    const created = await this.prisma.cartItem.create({
      data: {
        userId,
        productId,
        variantId,
        quantity: Math.min(clampedQty, 99),
      },
    });

    await this.customerClubService.trackCartActivity(userId);
    return created;
  }

  async updateQuantity(
    userId: number,
    productId: number,
    quantity: number,
    variantId = 0,
  ) {
    const item = await this.prisma.cartItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });
    if (!item) throw new NotFoundException("Item not found in cart");

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException("Product not found");

    const effectiveStock = variantId
      ? ((
          await this.prisma.productVariant.findUnique({
            where: { id: variantId },
          })
        )?.stock ?? product.stock)
      : product.stock;

    if (quantity > effectiveStock) {
      throw new BadRequestException(
        `Only ${effectiveStock} items available in stock`,
      );
    }

    if (quantity < product.minOrderQty) {
      throw new BadRequestException(
        `Minimum order quantity is ${product.minOrderQty}`,
      );
    }

    const updated = await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: Math.max(1, Math.min(quantity, 99)) },
    });

    await this.customerClubService.trackCartActivity(userId);

    return updated;
  }

  async remove(userId: number, productId: number, variantId = 0) {
    const item = await this.prisma.cartItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });
    if (!item) throw new NotFoundException("Item not found in cart");

    const deleted = await this.prisma.cartItem.delete({
      where: { id: item.id },
    });

    const remainingItems = await this.prisma.cartItem.count({
      where: { userId },
    });

    if (remainingItems === 0) {
      const activeCart = await this.prisma.customerClubCart.findFirst({
        where: { userId, status: "ACTIVE" },
        orderBy: { updatedAt: "desc" },
      });

      if (activeCart) {
        await this.customerClubService.cancelCartReminders(activeCart.id);
      }
    } else {
      await this.customerClubService.trackCartActivity(userId);
    }

    return deleted;
  }

  async clear(userId: number) {
    const result = await this.prisma.cartItem.deleteMany({
      where: { userId },
    });

    const activeCarts = await this.prisma.customerClubCart.findMany({
      where: { userId, status: "ACTIVE" },
      select: { id: true },
    });

    for (const cart of activeCarts) {
      await this.customerClubService.cancelCartReminders(cart.id);
    }

    return result;
  }

  async count(userId: number) {
    return this.prisma.cartItem.count({ where: { userId } });
  }

  // ─── Save for Later ─────────────────────────────────────

  async saveForLater(userId: number, productId: number, variantId = 0) {
    const item = await this.prisma.cartItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });
    if (!item) throw new NotFoundException("Item not found in cart");

    const existing = await this.prisma.savedItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });

    if (!existing) {
      await this.prisma.savedItem.create({
        data: { userId, productId, variantId },
      });
    }

    await this.prisma.cartItem.delete({
      where: { id: item.id },
    });

    const remainingItems = await this.prisma.cartItem.count({
      where: { userId },
    });

    if (remainingItems === 0) {
      const activeCarts = await this.prisma.customerClubCart.findMany({
        where: { userId, status: "ACTIVE" },
        select: { id: true },
      });

      for (const cart of activeCarts) {
        await this.customerClubService.cancelCartReminders(cart.id);
      }
    } else {
      await this.customerClubService.trackCartActivity(userId);
    }

    return { saved: true };
  }

  async getSavedItems(userId: number) {
    const items = await this.prisma.savedItem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: {
            accountingPrice: true,
            accountingTaxPercent: true,
            discountPercent: true,
            id: true,
            title: true,
            slug: true,
            price: true,
            salePrice: true,
            discountStartAt: true,
            discountEndAt: true,
            stock: true,
            images: true,
            isActive: true,
            status: true,
          },
        },
      },
    });

    const variantIds = [
      ...new Set(
        items
          .filter((i) => i.variantId != null && i.variantId > 0)
          .map((i) => i.variantId as number),
      ),
    ];
    const variants =
      variantIds.length > 0
        ? await this.prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              images: true,
            },
          })
        : [];
    const variantMap = new Map<number, unknown>(variants.map((v) => [v.id, v]));

    return items.map((item) => {
      const images = Array.isArray(item.product.images)
        ? (item.product.images as unknown as string[])
        : [];
      const variant = this.getVariant(variantMap, item.variantId);
      const variantImages: string[] = [];
      if (Array.isArray(variant?.images)) {
        variantImages.push(...(variant.images as unknown as string[]));
      }

      const accountingPricing = this.getAccountingPricing(item.product);

      const finalPrice = variant?.price ?? accountingPricing.finalPrice;

      const couponBasePrice =
        variant?.price != null
          ? Number(variant.price)
          : accountingPricing.taxableAmount;

      const taxPercent = Number(item.product.accountingTaxPercent);

      return {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId || undefined,
        variantName: variant?.name ?? null,
        title: item.product.title,
        price: finalPrice,
        image: variantImages[0] ?? images[0] ?? null,
        stock: variant?.stock ?? item.product.stock,
        slug: item.product.slug,
        isActive: item.product.isActive,
        couponBasePrice,
        taxPercent,
      };
    });
  }

  async moveToCart(userId: number, productId: number, variantId = 0) {
    const saved = await this.prisma.savedItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });
    if (!saved) throw new NotFoundException("Saved item not found");
    await this.prisma.savedItem.delete({ where: { id: saved.id } });

    await this.add(userId, productId, variantId, 1);
    return { moved: true };
  }
}
