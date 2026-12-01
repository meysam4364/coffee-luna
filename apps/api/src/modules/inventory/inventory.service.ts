import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async getMovements(productId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        where: { productId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          creator: { select: { id: true, name: true } },
          variant: { select: { id: true, name: true } },
        },
      }),
      this.prisma.stockMovement.count({ where: { productId } }),
    ]);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getAllProducts(page = 1, limit = 50, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { sku: { contains: search } },
      ];
    }
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          slug: true,
          sku: true,
          stock: true,
          lowStockThreshold: true,
          price: true,
          salePrice: true,
          isActive: true,
          images: true,
          category: { select: { id: true, name: true } },
          _count: { select: { stockMovements: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);
    return {
      data: products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async adjustStock(
    productId: number,
    type: string,
    quantity: number,
    reason: string,
    userId: number,
    variantId?: number,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException("Product not found");

    let stockChange = quantity;
    if (type === "OUT") stockChange = -Math.abs(quantity);
    else if (type === "IN") stockChange = Math.abs(quantity);

    const newStock = product.stock + stockChange;

    await this.prisma.product.update({
      where: { id: productId },
      data: { stock: Math.max(0, newStock) },
    });

    if (variantId) {
      const variant = await this.prisma.productVariant.findUnique({
        where: { id: variantId },
      });
      if (variant) {
        const newVariantStock = variant.stock + stockChange;
        await this.prisma.productVariant.update({
          where: { id: variantId },
          data: { stock: Math.max(0, newVariantStock) },
        });
      }
    }

    return this.prisma.stockMovement.create({
      data: {
        type: type as any,
        quantity: stockChange,
        reason,
        stockAfter: Math.max(0, newStock),
        productId,
        variantId: variantId || null,
        createdBy: userId,
      },
    });
  }

  async recordOrderMovement(
    productId: number,
    orderId: number,
    userId: number,
    quantity: number,
    variantId?: number,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) return null;

    return this.prisma.stockMovement.create({
      data: {
        type: "OUT",
        quantity: -Math.abs(quantity),
        reason: "فروش",
        stockAfter: product.stock,
        productId,
        variantId: variantId || null,
        orderId,
        createdBy: userId,
      },
    });
  }

  async recordCancelMovement(
    productId: number,
    orderId: number,
    userId: number,
    quantity: number,
    variantId?: number,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) return null;

    return this.prisma.stockMovement.create({
      data: {
        type: "IN",
        quantity: Math.abs(quantity),
        reason: "لغو سفارش",
        stockAfter: product.stock,
        productId,
        variantId: variantId || null,
        orderId,
        createdBy: userId,
      },
    });
  }

  async hasSufficientOrderStock(
    tx: any,
    orderId: number,
  ): Promise<boolean> {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) return false;

    const products = new Map<
      number,
      { trackVariantStock: boolean; stock: number }
    >();

    const variants = new Map<number, number>();

    for (const item of order.items) {
      let product = products.get(item.productId);

      if (!product) {
        const found = await tx.product.findUnique({
          where: { id: item.productId },
          select: {
            stock: true,
            trackVariantStock: true,
          },
        });

        if (!found) return false;

        product = {
          trackVariantStock: found.trackVariantStock,
          stock: found.stock,
        };

        products.set(item.productId, product);
      }

      if (product.trackVariantStock) {
        if (!item.variantId) return false;

        let variantStock = variants.get(item.variantId);

        if (variantStock === undefined) {
          const variant = await tx.productVariant.findFirst({
            where: {
              id: item.variantId,
              productId: item.productId,
            },
            select: { stock: true },
          });

          if (!variant) return false;
          variantStock = variant.stock;
        }

        if (
          variantStock === undefined ||
          variantStock < item.quantity
        ) {
          return false;
        }

        variants.set(item.variantId, variantStock - item.quantity);
      } else {
        if (product.stock < item.quantity) return false;

        product.stock -= item.quantity;
      }
    }

    return true;
  }

  async deductOrderStock(tx: any, orderId: number, userId: number) {
    await tx.$queryRaw`
      SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE
    `;

    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
  throw new NotFoundException("سفارش پیدا نشد");
}

    if (order.stockDeductedAt) return;

    for (const item of order.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: {
          id: true,
          title: true,
          trackVariantStock: true,
        },
      });

      if (!product) {
        throw new BadRequestException(
          `Product not found: ${item.productId}`,
        );
      }

      let stockAfter: number;

      if (product.trackVariantStock) {
        if (!item.variantId) {
          throw new BadRequestException(
            `Variant is required for product ${item.productId}`,
          );
        }

        const variantUpdate = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            productId: item.productId,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });

        if (variantUpdate.count !== 1) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.title}`,
          );
        }

        const variantStock = await tx.productVariant.aggregate({
          where: { productId: item.productId },
          _sum: { stock: true },
        });

        stockAfter = Number(variantStock._sum.stock ?? 0);

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: stockAfter },
        });
      } else {
        const productUpdate = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });

        if (productUpdate.count !== 1) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.title}`,
          );
        }

        const updatedProduct = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stock: true },
        });

        stockAfter = updatedProduct.stock;
      }

      await tx.stockMovement.create({
        data: {
          type: "OUT",
          quantity: item.quantity,
          reason: "فروش",
          stockAfter,
          productId: item.productId,
          variantId: item.variantId || null,
          orderId: order.id,
          createdBy: userId,
        },
      });
    }

    await tx.order.update({
      where: { id: orderId },
      data: { stockDeductedAt: new Date() },
    });
  }
}