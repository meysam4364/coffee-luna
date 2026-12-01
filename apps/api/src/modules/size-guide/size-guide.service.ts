import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { Prisma, SizeGuide } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import { SaveSizeGuideDto } from "./dto/size-guide.dto";

@Injectable()
export class SizeGuideService {
  constructor(private prisma: PrismaService) {}

  // فهرست محصولات برای پنل مدیریت
  async getAdminProducts(query: {
    page?: string;
    limit?: string;
    search?: string;
    status?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.ProductWhereInput = {
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(query.status === "active"
        ? { sizeGuide: { is: { isActive: true } } }
        : {}),
      ...(query.status === "inactive"
        ? { sizeGuide: { is: { isActive: false } } }
        : {}),
      ...(query.status === "none"
        ? { sizeGuide: { is: null } }
        : {}),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          sizeGuide: {
            select: {
              id: true,
              title: true,
              isActive: true,
              updatedAt: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // دریافت راهنمای یک محصول برای پنل مدیریت
  async getAdminSizeGuide(productId: number) {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new BadRequestException("شناسه محصول نامعتبر است");
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        title: true,
        slug: true,
        sizeGuide: true,
      },
    });

    if (!product) {
      throw new NotFoundException("محصول پیدا نشد");
    }

    return product;
  }

  // ایجاد یا ویرایش راهنمای سایزبندی
  async saveSizeGuide(productId: number, dto: SaveSizeGuideDto) {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new BadRequestException("شناسه محصول نامعتبر است");
    }

    if (!Array.isArray(dto.columns) || !Array.isArray(dto.rows)) {
      throw new BadRequestException("ساختار ستون‌ها و ردیف‌ها نامعتبر است");
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundException("محصول پیدا نشد");
    }

    const data: Prisma.SizeGuideUncheckedCreateInput = {
      productId,
      title: dto.title?.trim() || "راهنمای سایزبندی",
      columns: dto.columns as Prisma.InputJsonValue,
      rows: dto.rows as Prisma.InputJsonValue,
      isActive: dto.isActive ?? true,
    };

    return this.prisma.sizeGuide.upsert({
      where: { productId },
      create: data,
      update: {
        title: data.title,
        columns: data.columns,
        rows: data.rows,
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  // تغییر وضعیت فعال یا غیرفعال
  async updateStatus(productId: number, isActive: boolean) {
    const guide = await this.prisma.sizeGuide.findUnique({
      where: { productId },
    });

    if (!guide) {
      throw new NotFoundException("راهنمای سایزبندی این محصول وجود ندارد");
    }

    return this.prisma.sizeGuide.update({
      where: { productId },
      data: { isActive },
    });
  }

  // حذف راهنمای سایزبندی
  async deleteSizeGuide(productId: number) {
    const guide = await this.prisma.sizeGuide.findUnique({
      where: { productId },
    });

    if (!guide) {
      throw new NotFoundException("راهنمای سایزبندی پیدا نشد");
    }

    await this.prisma.sizeGuide.delete({
      where: { productId },
    });

    return { message: "راهنمای سایزبندی با موفقیت حذف شد" };
  }

  // دریافت عمومی راهنمای فعال در فروشگاه
  async getPublicSizeGuide(slug: string): Promise<SizeGuide> {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      select: {
        sizeGuide: true,
      },
    });

    if (!product?.sizeGuide || !product.sizeGuide.isActive) {
      throw new NotFoundException("راهنمای سایزبندی برای این محصول موجود نیست");
    }

    return product.sizeGuide;
  }
}