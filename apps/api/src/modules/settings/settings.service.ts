import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class SettingsService {
  private readonly defaults: Record<string, string> = {
    site_name: process.env.SITE_NAME || "فروشگاه من",
    site_description: `فروشگاه اینترنتی ${process.env.SITE_NAME || "فروشگاه من"}`,
    support_email: process.env.SUPPORT_EMAIL || "info@example.com",
    support_phone: "۰۲۱-۱۲۳۴۵۶۷۸",
    default_shipping: "post_pishtaz",
    top_banner_image: "",
    top_banner_link: "",
    top_banner_active: "false",
    currency: "ریال",
    amazing_bg_type: "gradient",
amazing_bg_color1: "#9f1830",
amazing_bg_color2: "#d72843",
amazing_bg_image: "",
amazing_bg_overlay: "25",
amazing_text_color: "#ffffff",
    slides: JSON.stringify([
      {
        bg: "from-[#ef4056] to-[#d8364a]",
        title: "فروش ویژه بهاره",
        desc: "تخفیف تا ۵۰٪ روی هزاران محصول",
      },
      {
        bg: "from-[#19bfd3] to-[#1599a8]",
        title: "محصولات دیجیتال",
        desc: "جدیدترین گوشی‌ها و لپ‌تاپ‌ها",
      },
      {
        bg: "from-[#f9a825] to-[#e8960c]",
        title: "مد و پوشاک",
        desc: "جدیدترین مدل‌های بهاره و تابستانه",
      },
    ]),
    sections: JSON.stringify([
      {
        type: "products",
        title: "جدیدترین محصولات",
        sort: "newest",
        count: 12,
      },
    ]),
    global_colors: JSON.stringify({
      primary: "#ef4056",
      secondary: "#19bfd3",
      text: "#3f3f3f",
      bg: "#f5f5f5",
      muted: "#81858b",
      success: "#28C76F",
      error: "#FF4C51",
      warning: "#FF9F43",
    }),
  };

  constructor(private prisma: PrismaService) {}

  async get(key: string): Promise<string> {
    const cfg = await this.prisma.siteConfig.findUnique({ where: { key } });
    return cfg?.value ?? this.defaults[key] ?? "";
  }


async getAll(): Promise<Record<string, string>> {
  const [rows, shopSettings] = await Promise.all([
    this.prisma.siteConfig.findMany(),
    this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    }),
  ]);

  const map: Record<string, string> = {};

  for (const row of rows) {
    map[row.key] = row.value;
  }

  for (const key of Object.keys(this.defaults)) {
    if (!map[key]) {
      map[key] = this.defaults[key];
    }
  }

  // تنظیمات فروشگاه
  map.tax_percent = String(shopSettings?.taxPercent ?? 0);
  map.min_order_amount = String(shopSettings?.minOrderAmount ?? 0);

  // تنظیمات تعمیرات
  map.maintenance_mode = String(
    shopSettings?.maintenanceMode ?? false
  );
  map.maintenance_message =
    shopSettings?.maintenanceMessage || "";

  map.cache_enabled = String(shopSettings?.cacheEnabled ?? true);
  map.robots_txt =
    shopSettings?.robotsTxt || map.robots_txt || "";

  // اطلاعات فروشگاه
  map.shop_name = shopSettings?.shopName || "";
  map.support_phone = shopSettings?.contactPhone || "";
  map.support_email = shopSettings?.contactEmail || "";
  map.contact_address = shopSettings?.contactAddress || "";
  map.shop_logo = shopSettings?.shopLogo || "";
  map.shop_favicon = shopSettings?.shopFavicon || "";
  map.shop_description = shopSettings?.shopDescription || "";
  map.social_instagram =
  map.social_instagram || "";

map.social_telegram =
  map.social_telegram || "";

map.social_whatsapp =
  map.social_whatsapp || "";

map.social_bale =
  shopSettings?.socialBale || map.social_bale || "";

map.social_rubika =
  shopSettings?.socialRubika || map.social_rubika || "";

  map.social_instagram = shopSettings?.socialInstagram || map.social_instagram || "";
map.social_telegram = shopSettings?.socialTelegram || map.social_telegram || "";
map.social_whatsapp = shopSettings?.socialWhatsapp || map.social_whatsapp || "";

  return map;
}


  async set(key: string, value: string): Promise<void> {
    await this.prisma.siteConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }


async setMany(data: Record<string, string>): Promise<void> {
  const hasMaintenanceMode = Object.prototype.hasOwnProperty.call(
    data,
    "maintenance_mode",
  );

  const hasMaintenanceMessage = Object.prototype.hasOwnProperty.call(
    data,
    "maintenance_message",
  );

  // ذخیره وضعیت و پیام تعمیرات در جدول ShopSettings
  if (hasMaintenanceMode || hasMaintenanceMessage) {
    await this.prisma.shopSettings.upsert({
      where: { id: "singleton" },
      update: {
        ...(hasMaintenanceMode && {
          maintenanceMode: data.maintenance_mode === "true",
        }),
        ...(hasMaintenanceMessage && {
          maintenanceMessage: data.maintenance_message,
        }),
      },
      create: {
        id: "singleton",
        maintenanceMode: hasMaintenanceMode
          ? data.maintenance_mode === "true"
          : false,
        maintenanceMessage: hasMaintenanceMessage
          ? data.maintenance_message
          : null,
      },
    });
  }

  // ذخیره سایر تنظیمات در جدول SiteConfig
  for (const [key, value] of Object.entries(data)) {
    if (key === "maintenance_mode" || key === "maintenance_message") {
      continue;
    }

    await this.set(key, value);
  }
}

}
