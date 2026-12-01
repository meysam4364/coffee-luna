import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class PromoBannersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.promoBanner.findMany({
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findActive() {
    return this.prisma.promoBanner.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findOne(id: number) {
    const banner = await this.prisma.promoBanner.findUnique({
      where: { id },
    });

    if (!banner) {
      throw new NotFoundException("Promo banner not found");
    }

    return banner;
  }

  async create(dto: any) {
    return this.prisma.promoBanner.create({
      data: {
        badge: dto.badge || null,
        title: dto.title,
        description: dto.description || null,
        image: dto.image || null,
        buttonText: dto.buttonText || null,
        link: dto.link || null,
        sortOrder: Number(dto.sortOrder ?? 0),
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: number, dto: any) {
    await this.findOne(id);

    return this.prisma.promoBanner.update({
      where: { id },
      data: {
        badge: dto.badge !== undefined ? dto.badge || null : undefined,
        title: dto.title !== undefined ? dto.title : undefined,
        description:
          dto.description !== undefined
            ? dto.description || null
            : undefined,
        image: dto.image !== undefined ? dto.image || null : undefined,
        buttonText:
          dto.buttonText !== undefined
            ? dto.buttonText || null
            : undefined,
        link: dto.link !== undefined ? dto.link || null : undefined,
        sortOrder:
          dto.sortOrder !== undefined
            ? Number(dto.sortOrder)
            : undefined,
        isActive:
          dto.isActive !== undefined
            ? Boolean(dto.isActive)
            : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.promoBanner.delete({
      where: { id },
    });
  }
}