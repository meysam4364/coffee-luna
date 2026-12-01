import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================================================
  // DEFAULT CONTENT
  // =========================================================

private getDefaultAboutContent() {
  return {
    schema_version: 1,

    hero: {
      title: "درباره ما",
      description:
        "ما در اطلسو تلاش می‌کنیم تجربه‌ای مطمئن، ساده و لذت‌بخش برای خرید آنلاین فراهم کنیم.",
    },

    whyUs: [
      {
        title: "ضمانت اصالت کالا",
        description:
          "تمام محصولات با ضمانت اصالت و کیفیت در اختیار شما قرار می‌گیرند.",
        icon: "fa6-solid:shield-halved",
      },
      {
        title: "بهترین قیمت‌ها",
        description:
          "تلاش می‌کنیم محصولات را با قیمت رقابتی و منصفانه ارائه کنیم.",
        icon: "fa6-solid:tag",
      },
      {
        title: "ارسال سریع",
        description:
          "سفارش شما در سریع‌ترین زمان ممکن آماده و ارسال خواهد شد.",
        icon: "fa6-solid:truck-fast",
      },
    ],

    stats: [
      {
        value: "۱۰+",
        label: "سال تجربه",
      },
      {
        value: "۵۰٬۰۰۰+",
        label: "مشتری راضی",
      },
      {
        value: "۱۰۰٬۰۰۰+",
        label: "سفارش موفق",
      },
    ],

    team: [
      {
        name: "علی محمدی",
        role: "مدیر عامل",
        image: "",
      },
      {
        name: "سارا احمدی",
        role: "مدیر فروش",
        image: "",
      },
      {
        name: "رضا کریمی",
        role: "مدیر فنی",
        image: "",
      },
      {
        name: "مریم حسینی",
        role: "مدیر پشتیبانی",
        image: "",
      },
    ],
  };
}

private getDefaultContactContent() {
  return {
    schema_version: 1,

    hero: {
      title: "تماس با ما",
      description:
        "اگر سوالی دارید یا به راهنمایی نیاز دارید، کارشناسان ما آماده پاسخگویی به شما هستند.",
    },

    address:
      "تهران، خیابان ولیعصر، کوچه گلستان، پلاک ۱۲۳، واحد ۵",

    phones: [
      "۰۲۱-۱۲۳۴۵۶۷۸",
      "۰۹۱۲-۱۲۳۴۵۶۷",
    ],

    emails: [
      "info@atlasso.ir",
      "support@atlasso.ir",
    ],

    workingHours: [
      "شنبه تا چهارشنبه: ۹ تا ۱۸",
      "پنجشنبه: ۹ تا ۱۴",
      "جمعه: تعطیل",
    ],
  };
}

  // =========================================================
  // HELPERS
  // =========================================================

  private parseContentJson(value: unknown) {
    if (!value) {
      return null;
    }

    if (typeof value === "object") {
      return value;
    }

    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    }

    return null;
  }

  private stringifyContentJson(value: unknown) {
    if (value == null) {
      return null;
    }

    if (typeof value === "string") {
      return value;
    }

    return JSON.stringify(value);
  }

  // =========================================================
  // DEFAULT PAGES
  // =========================================================

  async ensureDefaultPages() {
    const about = await this.prisma.page.upsert({
      where: {
        slug: "about-us",
      },

      update: {},

      create: {
        title: "درباره ما",
        slug: "about-us",

        content: "",

        contentJson: JSON.stringify(this.getDefaultAboutContent()),

        metaTitle: "درباره ما | اطلسو",
        metaDesc:
          "با اطلسو بیشتر آشنا شوید و درباره خدمات، تیم و ارزش‌های ما اطلاعات بیشتری کسب کنید.",

        isActive: true,
        sortOrder: 90,

        // اگر در مدل Page این دو فیلد را داری:
        type: "LANDING" as any,
        status: "PUBLISHED" as any,
      } as any,
    });

    const contact = await this.prisma.page.upsert({
      where: {
        slug: "contact-us",
      },

      update: {},

      create: {
        title: "تماس با ما",
        slug: "contact-us",

        content: "",

        contentJson: JSON.stringify(this.getDefaultContactContent()),

        metaTitle: "تماس با ما | اطلسو",
        metaDesc:
          "راه‌های ارتباط با اطلسو، شماره تماس، ایمیل، آدرس و ساعات کاری.",

        isActive: true,
        sortOrder: 91,

        type: "LANDING" as any,
        status: "PUBLISHED" as any,
      } as any,
    });

    return {
      about,
      contact,
    };
  }

  // =========================================================
  // GET ALL
  // =========================================================

  async findAll() {
    return this.prisma.page.findMany({
      orderBy: [
        {
          sortOrder: "asc",
        },
        {
          id: "asc",
        },
      ],
    });
  }

  // =========================================================
  // ACTIVE
  // =========================================================

  async findActive() {
    const now = new Date();

    return this.prisma.page.findMany({
      where: {
        isActive: true,

        AND: [
          {
            OR: [
              {
                publishAt: null,
              },
              {
                publishAt: {
                  lte: now,
                },
              },
            ],
          },

          {
            OR: [
              {
                unpublishAt: null,
              },
              {
                unpublishAt: {
                  gt: now,
                },
              },
            ],
          },
        ],
      },

      orderBy: [
        {
          sortOrder: "asc",
        },
        {
          id: "asc",
        },
      ],
    });
  }

  // =========================================================
  // GET BY SLUG
  // =========================================================

  async findBySlug(slug: string) {
    let page = await this.prisma.page.findUnique({
      where: {
        slug,
      },
    });

    // اگر صفحات سیستمی وجود نداشتند خودکار ساخته شوند
    if (
      !page &&
      (slug === "about-us" || slug === "contact-us")
    ) {
      await this.ensureDefaultPages();

      page = await this.prisma.page.findUnique({
        where: {
          slug,
        },
      });
    }

    if (!page) {
      throw new NotFoundException("صفحه پیدا نشد");
    }

    if (!page.isActive) {
      throw new NotFoundException("صفحه فعال نیست");
    }

    const now = new Date();

    if (page.publishAt && page.publishAt > now) {
      throw new NotFoundException("صفحه هنوز منتشر نشده است");
    }

    if (page.unpublishAt && page.unpublishAt <= now) {
      throw new NotFoundException("صفحه منقضی شده است");
    }

    return page;
  }

  // =========================================================
  // GET ONE
  // =========================================================

  async findOne(id: number) {
    const page = await this.prisma.page.findUnique({
      where: {
        id,
      },
    });

    if (!page) {
      throw new NotFoundException("صفحه پیدا نشد");
    }

    return page;
  }

  // =========================================================
  // CREATE
  // =========================================================

  async create(data: any) {
    const contentJson = this.parseContentJson(data.contentJson);

    return this.prisma.page.create({
      data: {
        title: data.title,
        slug: data.slug,

        type: data.type ?? "LANDING",
        status: data.status ?? "DRAFT",

        content: data.content ?? "",

        contentJson: contentJson
          ? JSON.stringify(contentJson)
          : null,

        customCss: data.customCss ?? null,

        metaTitle: data.metaTitle ?? null,
        metaDesc: data.metaDesc ?? null,

        isActive:
          data.isActive !== undefined
            ? Boolean(data.isActive)
            : true,

        sortOrder: Number(data.sortOrder ?? 0),

        publishAt: data.publishAt
          ? new Date(data.publishAt)
          : null,

        unpublishAt: data.unpublishAt
          ? new Date(data.unpublishAt)
          : null,
      } as any,
    });
  }

  // =========================================================
  // UPDATE
  // =========================================================

  async update(
    id: number,
    data: any,
    userId?: number,
  ) {
    const page = await this.prisma.page.findUnique({
      where: {
        id,
      },
    });

    if (!page) {
      throw new NotFoundException("صفحه پیدا نشد");
    }

    let contentJson = data.contentJson;

    if (contentJson !== undefined) {
      const parsed = this.parseContentJson(contentJson);

      contentJson = parsed
        ? JSON.stringify(parsed)
        : null;
    }

    const updated = await this.prisma.page.update({
      where: {
        id,
      },

      data: {
        ...(data.title !== undefined && {
          title: data.title,
        }),

        ...(data.slug !== undefined && {
          slug: data.slug,
        }),

        ...(data.type !== undefined && {
          type: data.type,
        }),

        ...(data.status !== undefined && {
          status: data.status,
        }),

        ...(data.content !== undefined && {
          content: data.content,
        }),

        ...(data.contentJson !== undefined && {
          contentJson,
        }),

        ...(data.customCss !== undefined && {
          customCss: data.customCss,
        }),

        ...(data.metaTitle !== undefined && {
          metaTitle: data.metaTitle,
        }),

        ...(data.metaDesc !== undefined && {
          metaDesc: data.metaDesc,
        }),

        ...(data.isActive !== undefined && {
          isActive: Boolean(data.isActive),
        }),

        ...(data.sortOrder !== undefined && {
          sortOrder: Number(data.sortOrder),
        }),

        ...(data.publishAt !== undefined && {
          publishAt: data.publishAt
            ? new Date(data.publishAt)
            : null,
        }),

        ...(data.unpublishAt !== undefined && {
          unpublishAt: data.unpublishAt
            ? new Date(data.unpublishAt)
            : null,
        }),
      } as any,
    });

    return updated;
  }

  // =========================================================
  // DELETE
  // =========================================================

  async remove(id: number) {
    const page = await this.prisma.page.findUnique({
      where: {
        id,
      },
    });

    if (!page) {
      throw new NotFoundException("صفحه پیدا نشد");
    }

    if (
      page.slug === "about-us" ||
      page.slug === "contact-us"
    ) {
      throw new BadRequestException(
        "صفحات درباره ما و تماس با ما صفحات سیستمی هستند و قابل حذف نیستند."
      );
    }

    return this.prisma.page.delete({
      where: {
        id,
      },
    });
  }
}