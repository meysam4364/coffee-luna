import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { EncryptionService } from "../settings/encryption.service";

@Injectable()
export class AdminSettingsService {
  constructor(
    private prisma: PrismaService,
    private encryption: EncryptionService,
  ) {}

  private readonly sensitiveFields = [
    "zarinpalMerchant",
    "smsApiKey",
    "melipayamakUsername",
    "melipayamakPassword",
    "zibalMerchant",
  ] as const;

  /**
   * Decrypt sensitive settings for internal backend use only.
   * Never return these values from the admin settings API.
   */
  async getForRuntime() {
    let settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    });

    if (!settings) {
      settings = await this.prisma.shopSettings.create({
        data: { id: "singleton" },
      });
    }

    const result: Record<string, any> = { ...settings };

    for (const field of this.sensitiveFields) {
      const value = (settings as any)[field];

      try {
        result[field] = value
          ? this.encryption.decrypt(value)
          : "";
      } catch {
        // Do not expose ciphertext or break unrelated settings if a
        // previously encrypted value cannot be decrypted.
        result[field] = "";
      }
    }

    return result;
  }

  /**
   * Return settings safe for the admin UI.
   * Secret values are never included in the response.
   */
  async get() {
    let settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    });

    if (!settings) {
      settings = await this.prisma.shopSettings.create({
        data: { id: "singleton" },
      });
    }

    const result: Record<string, any> = { ...settings };

    for (const field of this.sensitiveFields) {
      result[`has${field[0].toUpperCase()}${field.slice(1)}`] =
        Boolean((settings as any)[field]);

      delete result[field];
    }

    return result;
  }

  async update(
    data: Partial<{
      shopName: string;
      shopLogo: string;
      shopFavicon: string;
      shopDescription: string;
      contactPhone: string;
      contactEmail: string;
      contactAddress: string;
      socialInstagram: string;
      socialTelegram: string;
      socialWhatsapp: string;
      socialBale: string;
      socialRubika: string;
      metaTitle: string;
      metaDescription: string;
      zarinpalMerchant: string | null;
      zibalMerchant: string | null;
      smsProvider: string;
      smsApiKey: string;
      melipayamakUsername: string;
      melipayamakPassword: string;
      melipayamakFrom: string;
      melipayamakOtpBodyId: string;
      orderSmsTemplate: string;
      minOrderAmount: number;
      taxPercent: number;
      walletBonusPercent: number;
      walletBonusFromDate: Date;
      walletBonusToDate: Date;
      maintenanceMode: boolean;
      maintenanceMessage: string;
      cacheEnabled: boolean;
      robotsTxt: string;
      clearZarinpalMerchant: boolean;
      clearZibalMerchant: boolean;
    }>,
    adminId?: number,
  ) {
    const previous = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    });

  const {
  clearZarinpalMerchant,
  clearZibalMerchant,
  ...settingsData
} = data;

const encrypted: Record<string, any> = { ...settingsData };

// حذف واقعی مرچنت زرین‌پال
if (clearZarinpalMerchant === true) {
  encrypted.zarinpalMerchant = null;
}

// حذف واقعی مرچنت زیبال
if (clearZibalMerchant === true) {
  encrypted.zibalMerchant = null;
}

// رمزنگاری سایر اطلاعات محرمانه
for (const field of this.sensitiveFields) {
  const value = encrypted[field];

  // رشته خالی یعنی مقدار قبلی حفظ شود
  if (value === "") {
    delete encrypted[field];
  } else if (typeof value === "string" && value.length > 0) {
    encrypted[field] = this.encryption.encrypt(value);
  }
}

    const result = await this.prisma.shopSettings.upsert({
      where: { id: "singleton" },
      update: encrypted,
      create: { id: "singleton", ...encrypted },
    });

    if (previous && adminId) {
      const changedFields: string[] = [];

      for (const [key, value] of Object.entries(data)) {
  if (key === "clearZarinpalMerchant" || key === "clearZibalMerchant") {
    if (value === true) {
      changedFields.push(
        key === "clearZarinpalMerchant"
          ? "zarinpalMerchant"
          : "zibalMerchant",
      );
    }
    continue;
  }

  if (this.sensitiveFields.includes(key as any)) {
          // Never compare or log plaintext secrets.
          if (typeof value === "string" && value.length > 0) {
            changedFields.push(key);
          }
          continue;
        }

        if (
          JSON.stringify((previous as any)[key]) !==
          JSON.stringify(value)
        ) {
          changedFields.push(key);
        }
      }

      if (changedFields.length > 0) {
        const existingLog = await this.prisma.siteConfig.findUnique({
          where: { key: "settings_change_log" },
        });

        let log: any[] = [];

        try {
          log = existingLog ? JSON.parse(existingLog.value) : [];
          if (!Array.isArray(log)) log = [];
        } catch {
          log = [];
        }

        log.push({
          timestamp: new Date().toISOString(),
          changedFields,
          adminId,
        });

        await this.prisma.siteConfig.upsert({
          where: { key: "settings_change_log" },
          update: { value: JSON.stringify(log) },
          create: {
            key: "settings_change_log",
            value: JSON.stringify(log),
          },
        });
      }
    }

    // Do not return stored encrypted credentials to the caller.
    const safeResult: Record<string, any> = { ...result };

    for (const field of this.sensitiveFields) {
      safeResult[`has${field[0].toUpperCase()}${field.slice(1)}`] =
        Boolean((result as any)[field]);

      delete safeResult[field];
    }

    return safeResult;
  }
}