import { Injectable } from "@nestjs/common";
import * as crypto from "crypto";

@Injectable()
export class EncryptionService {
  private readonly algorithm = "aes-256-gcm";
  private readonly key: Buffer;

  constructor() {
    const secret = process.env.ENCRYPTION_KEY;

    if (!secret || secret.length < 32) {
      throw new Error(
        "ENCRYPTION_KEY must be configured with at least 32 characters",
      );
    }

    // کلید ثابت بین اجراهای برنامه؛ برای رمزگشایی مجدد باید همین secret حفظ شود.
    this.key = crypto.scryptSync(
      secret,
      "Atlas-Shop:EncryptionService:v1",
      32,
    );
  }

  encrypt(text: string): string {
    if (!text) return text;

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag().toString("hex");

    return `v1:${iv.toString("hex")}:${authTag}:${encrypted}`;
  }

  decrypt(encryptedText: string): string {
    if (!encryptedText) return encryptedText;

    // مقادیر قدیمیِ متن ساده همچنان قابل خواندن‌اند.
    if (!encryptedText.startsWith("v1:")) {
      // فرمت قدیمی شامل IV و ciphertext بود، اما salt لازم ذخیره نشده بود.
      // رمزگشایی مطمئن آن داده‌ها با این نسخه ممکن نیست.
      if (encryptedText.includes(":")) {
        return "";
      }

      return encryptedText;
    }

    try {
      const parts = encryptedText.split(":");

      if (parts.length !== 4) {
        throw new Error("Invalid encrypted data format");
      }

      const [, ivHex, authTagHex, encrypted] = parts;
      const iv = Buffer.from(ivHex, "hex");
      const authTag = Buffer.from(authTagHex, "hex");

      const decipher = crypto.createDecipheriv(
        this.algorithm,
        this.key,
        iv,
      );

      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted, "hex", "utf8");
      decrypted += decipher.final("utf8");

      return decrypted;
    } catch {
      throw new Error(
        "Decryption failed. Check ENCRYPTION_KEY and stored encrypted data.",
      );
    }
  }
}