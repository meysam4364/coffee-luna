import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import {
  CreateCategoryDto,
  UpdateCategoryDto,
} from "./dto/create-category.dto";

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    // ابتدا دسته‌هایی را پیدا می‌کنیم که محصول فعال دارند.
    const activeCategories = await this.prisma.category.findMany({
      where: {
        OR: [
          {
            mainProducts: {
              some: {
                isActive: true,
              },
            },
          },
          {
            products: {
              some: {
                product: {
                  isActive: true,
                },
              },
            },
          },
        ],
      },
      select: {
        id: true,
        parentId: true,
      },
    });

    // برای حفظ والدهای دسته‌های دارای محصول
    const allCategories = await this.prisma.category.findMany({
      select: {
        id: true,
        parentId: true,
      },
    });

    const parentById = new Map<number, number | null>(
      allCategories.map((category) => [category.id, category.parentId]),
    );

    const visibleIds = new Set<number>();

    for (const category of activeCategories) {
      let currentId: number | null = category.id;

      while (currentId !== null && !visibleIds.has(currentId)) {
        visibleIds.add(currentId);
        currentId = parentById.get(currentId) ?? null;
      }
    }

    if (visibleIds.size === 0) {
      return [];
    }

    return this.prisma.category.findMany({
      where: {
        id: {
          in: [...visibleIds],
        },
      },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findAllForAdmin() {
    return this.prisma.category.findMany({
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findTree() {
    const categories = await this.findAll();

    const map = new Map<number, any>();
    const roots: any[] = [];

    for (const category of categories) {
      map.set(category.id, {
        ...category,
        children: [],
      });
    }

    for (const category of categories) {
      const node = map.get(category.id);

      if (category.parentId && map.has(category.parentId)) {
        map.get(category.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }

  async findById(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    return category;
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        children: true,
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        image: dto.image,
        metaTitle: dto.metaTitle,
        metaDesc: dto.metaDesc,
        parentId: dto.parentId ?? null,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.slug !== undefined && { slug: dto.slug }),
        ...(dto.description !== undefined && {
          description: dto.description,
        }),
        ...(dto.image !== undefined && { image: dto.image }),
        ...(dto.metaTitle !== undefined && {
          metaTitle: dto.metaTitle,
        }),
        ...(dto.metaDesc !== undefined && {
          metaDesc: dto.metaDesc,
        }),
        ...(dto.parentId !== undefined && {
          parentId: dto.parentId,
        }),
        ...(dto.sortOrder !== undefined && {
          sortOrder: dto.sortOrder,
        }),
      },
    });
  }

  async remove(id: number) {
    await this.findById(id);

    const mainProductCount = await this.prisma.product.count({
      where: { categoryId: id },
    });

    if (mainProductCount > 0) {
      throw new BadRequestException(
        `${mainProductCount} محصول از این دسته‌بندی به عنوان دسته اصلی استفاده می‌کنند. ابتدا محصولات را به دسته دیگری منتقل کنید.`,
      );
    }

    // زیر‌دسته‌ها قبل از حذف والد مستقل می‌شوند.
    await this.prisma.category.updateMany({
      where: { parentId: id },
      data: { parentId: null },
    });

    return this.prisma.category.delete({
      where: { id },
    });
  }
}
