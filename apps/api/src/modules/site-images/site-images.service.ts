import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class SiteImagesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.siteImage.findMany({
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findActive() {
    return this.prisma.siteImage.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        sortOrder: "asc",
      },
    });
  }

  async findOne(id: number) {
    const image = await this.prisma.siteImage.findUnique({
      where: { id },
    });

    if (!image) {
      throw new NotFoundException("Site image not found");
    }

    return image;
  }

  async create(dto: any) {
    return this.prisma.siteImage.create({
      data: {
        image: dto.image,
        link: dto.link || null,
        sortOrder: Number(dto.sortOrder ?? 0),
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: number, dto: any) {
    await this.findOne(id);

    return this.prisma.siteImage.update({
      where: { id },
      data: {
        image:
          dto.image !== undefined
            ? dto.image
            : undefined,

        link:
          dto.link !== undefined
            ? dto.link || null
            : undefined,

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

    return this.prisma.siteImage.delete({
      where: { id },
    });
  }
}