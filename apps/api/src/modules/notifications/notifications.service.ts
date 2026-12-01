import { Injectable, Optional } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { NotificationTemplatesService } from "../notification-templates/notification-templates.service";



function sanitizeUnicode(value: string): string {
  let result = "";

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);

    // High surrogate
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);

      if (next >= 0xdc00 && next <= 0xdfff) {
        result += value[i] + value[i + 1];
        i++;
      } else {
        result += "\uFFFD";
      }
    }
    // Unpaired low surrogate
    else if (code >= 0xdc00 && code <= 0xdfff) {
      result += "\uFFFD";
    } else {
      result += value[i];
    }
  }

  return result;
}


@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    @Optional() private templatesService?: NotificationTemplatesService,
  ) {}

  async findByUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);
    return { data, total, unreadCount, page, limit };
  }

  async unreadCount(userId: number) {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }

  async markAsRead(id: number, userId: number) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: number) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async create(
  userId: number,
  type: string,
  title: string,
  message?: string,
  link?: string,
  vars?: Record<string, string | number>,
) {
  if (this.templatesService && vars) {
    const rendered = await this.templatesService.renderNotification(
      type,
      vars,
    );

    if (rendered) {
      return this.prisma.notification.create({
        data: {
          userId,
          type,
          title: sanitizeUnicode(rendered.title),
          message: sanitizeUnicode(rendered.message || message || ""),
          link: link ? sanitizeUnicode(link) : undefined,
        },
      });
    }
  }

  return this.prisma.notification.create({
    data: {
      userId,
      type,
      title: sanitizeUnicode(title),
      message: message ? sanitizeUnicode(message) : undefined,
      link: link ? sanitizeUnicode(link) : undefined,
    },
  });
}

  async delete(id: number, userId: number) {
    return this.prisma.notification.deleteMany({ where: { id, userId } });
  }

  async findAllAdmin(page = 1, limit = 20, userId?: number) {
    const where: any = {};
    if (userId) where.userId = userId;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where }),
    ]);
    return { data, total, page, limit };
  }
}
