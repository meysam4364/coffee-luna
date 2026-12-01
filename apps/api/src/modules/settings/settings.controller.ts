
import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  Header,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { SettingsService } from "./settings.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

function safeJsonParse(value: string | undefined, fallback: any = null) {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

@ApiTags("Settings")
@Controller("settings")
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // فقط مدیران اجازه مشاهده تمام تنظیمات را دارند
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get all settings (admin only)" })
  async getAll() {
    return this.settingsService.getAll();
  }

  @Get("maintenance-debug")
async maintenanceDebug() {
  const settings = await this.settingsService.getAll();

  return {
    maintenance_mode: settings.maintenance_mode,
    maintenance_message: settings.maintenance_message,
    maintenanceMode: settings.maintenance_mode === "true",
  };
}

  // تنظیمات عمومی فروشگاه بدون نیاز به ورود
  @Get("public")
  @ApiOperation({ summary: "Get safe public settings" })
  async getPublic() {
    const all = await this.settingsService.getAll();

    return {
      wallet_payment: all.wallet_payment || "true",
      // اطلاعات عمومی سایت
      site_name: all.site_name || "",
      site_description: all.site_description || "",

      // اطلاعات فروشگاه
      shop_name: all.shop_name || all.site_name || "",
      shop_description:
        all.shop_description || all.site_description || "",
      shop_logo: all.shop_logo || "",
      shop_favicon: all.shop_favicon || "",

      // اطلاعات تماس
      support_phone: all.support_phone || "",
      support_email: all.support_email || "",
      contact_address: all.contact_address || "",

      // شبکه‌های اجتماعی
      social_instagram: all.social_instagram || "",
      social_telegram: all.social_telegram || "",
      social_whatsapp: all.social_whatsapp || "",
      social_bale: all.social_bale || "",
      social_rubika: all.social_rubika || "",

      // بنر تبلیغاتی بالای هدر
top_banner_image: all.top_banner_image || "",
top_banner_link: all.top_banner_link || "",
top_banner_active: all.top_banner_active === "true",

// طراحی بخش پیشنهاد شگفت‌انگیز
amazing_bg_type: all.amazing_bg_type || "gradient",
amazing_bg_color1: all.amazing_bg_color1 || "#9f1830",
amazing_bg_color2: all.amazing_bg_color2 || "#d72843",
amazing_bg_image: all.amazing_bg_image || "",
amazing_bg_overlay: all.amazing_bg_overlay || "25",
amazing_text_color: all.amazing_text_color || "#ffffff",

      // تنظیمات نمایشی سایت
      slides: safeJsonParse(all.slides, []),
      sections: safeJsonParse(all.sections, []),
      footer_config: safeJsonParse(all.footer_config, null),
      header_config: safeJsonParse(all.header_config, null),
      global_colors: safeJsonParse(all.global_colors, null),

      // تنظیمات عمومی فروش
      register_phone_required:
        all.register_phone_required || "false",
      register_address_required:
        all.register_address_required || "false",
      register_postalcode_required:
        all.register_postalcode_required || "false",

      taxPercent: Number(all.tax_percent || 0),
      minOrderAmount: Number(all.min_order_amount || 0),

      // وضعیت نگهداری سایت
      maintenanceMode: all.maintenance_mode === "true",
      maintenanceMessage: all.maintenance_message || "",
    };
  }

  @Get("robots.txt")
  @Header("Content-Type", "text/plain")
  @ApiOperation({ summary: "Get configured robots.txt content" })
  async robotsTxt() {
    const all = await this.settingsService.getAll();
    return all.robots_txt || "User-agent: *\nAllow: /\n";
  }

  @Put()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update settings (admin)" })
  async update(@Body() body: Record<string, string>) {
    await this.settingsService.setMany(body);
    return { message: "Settings updated" };
  }
}
