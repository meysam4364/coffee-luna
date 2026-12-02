import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../common/prisma.service";
import { EncryptionService } from "../settings/encryption.service";

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly melipayamakUrl =
    "https://rest.payamak-panel.com/api/SendSMS";

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}

  private async getSettings() {
    const settings = await this.prisma.shopSettings.findUnique({
      where: { id: "singleton" },
    });

    return settings;
  }

  private decryptSecret(value: string | null | undefined): string {
    if (!value) return "";

    try {
      return this.encryption.decrypt(value);
    } catch {
      throw new Error(
        "ط§ظ…ع©ط§ظ† ط®ظˆط§ظ†ط¯ظ† ط§ط·ظ„ط§ط¹ط§طھ ظ…ط­ط±ظ…ط§ظ†ظ‡ ظ¾غŒط§ظ…ع© ظˆط¬ظˆط¯ ظ†ط¯ط§ط±ط¯. طھظ†ط¸غŒظ…ط§طھ ط±ظ…ط²ظ†ع¯ط§ط±غŒ ط±ط§ ط¨ط±ط±ط³غŒ ع©ظ†غŒط¯.",
      );
    }
  }


private async postForm(
  url: string,
  values: Record<string, string>,
): Promise<string> {
  const body = new URLSearchParams(values);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      signal: controller.signal,
    });

    const result = await response.text();

    if (!response.ok) {
      this.logger.error(
        `SMS provider HTTP error: ${response.status}`,
      );
      throw new Error(
        `SMS provider HTTP request failed (${response.status}).`,
      );
    }

    return result.trim();
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "SMS provider request timed out; delivery status may be unknown.",
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}


  private async sendMelipayamak(
    phone: string,
    message: string,
  ): Promise<void> {
    const settings = await this.getSettings();

    const username = this.decryptSecret(settings?.melipayamakUsername);
    const password = this.decryptSecret(settings?.melipayamakPassword);
    const from = settings?.melipayamakFrom || "";

    if (!username || !password || !from) {
      throw new Error(
        "طھظ†ط¸غŒظ…ط§طھ ظ…ظ„غŒ ظ¾غŒط§ظ…ع© ظ†ط§ظ‚طµ ط§ط³طھط› ظ†ط§ظ… ع©ط§ط±ط¨ط±غŒطŒ ط±ظ…ط² ظ¾ظ†ظ„ ظˆ ط´ظ…ط§ط±ظ‡ ظپط±ط³طھظ†ط¯ظ‡ ط±ط§ ظˆط§ط±ط¯ ع©ظ†غŒط¯.",
      );
    }

    const result = await this.postForm(
      `${this.melipayamakUrl}/SendSMS`,
      {
        username,
        password,
        to: phone,
        from,
        text: message,
        isFlash: "false",
      },
    );

this.assertMelipayamakSuccess(result);
  }

  async sendMelipayamakPattern(
    phone: string,
    bodyId: string,
    tokens: string[],
  ): Promise<void> {
    const settings = await this.getSettings();

    const username = this.decryptSecret(settings?.melipayamakUsername);
    const password = this.decryptSecret(settings?.melipayamakPassword);
    if (!username || !password || !bodyId) {
      throw new Error(
        "ط¨ط±ط§غŒ ط§ط±ط³ط§ظ„ OTP ط¨ط§غŒط¯ ظ†ط§ظ… ع©ط§ط±ط¨ط±غŒطŒ ط±ظ…ط² ظ¾ظ†ظ„ ظˆ ط´ظ†ط§ط³ظ‡ ط§ظ„ع¯ظˆغŒ ظ…ظ„غŒ ظ¾غŒط§ظ…ع© طھظ†ط¸غŒظ… ط´ط¯ظ‡ ط¨ط§ط´ظ†ط¯.",
      );
    }



    const result = await this.postForm(
      `${this.melipayamakUrl}/BaseServiceNumber`,
      {
        username,
        password,
        to: phone,
        bodyId,
        text: tokens.join(";"),
      },
    );

    this.assertMelipayamakSuccess(result);
  }




private assertMelipayamakSuccess(rawResult: string): void {
  const value = rawResult.trim();

  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    parsed = null;
  }

  if (parsed !== null && typeof parsed === "object") {
    const response = parsed as {
      RetStatus?: unknown;
      Value?: unknown;
      StrRetStatus?: unknown;
    };

    const hasRetStatus =
      response.RetStatus !== undefined &&
      response.RetStatus !== null;

    const retStatus = Number(response.RetStatus);
    const messageId = String(response.Value ?? "").trim();

    const validMessageId = /^[1-9]\d*$/.test(messageId);

    if (
      (hasRetStatus && (!Number.isFinite(retStatus) || retStatus !== 1)) ||
      !validMessageId
    ) {
      this.logger.error(
        "Melipayamak returned a rejected or invalid response.",
      );

      throw new Error(
        `Melipayamak did not confirm SMS acceptance: ${String(
          response.StrRetStatus ?? "Unknown response",
        )}`,
      );
    }

    return;
  }

  // Accept a plain positive numeric message ID.
  if (/^[1-9]\d*$/.test(value)) {
    return;
  }

  this.logger.error("Melipayamak returned an unrecognized response.");

  throw new Error(
    "Melipayamak returned an unrecognized response; SMS acceptance could not be confirmed.",
  );
}



  private async sendKavenegar(
    phone: string,
    message: string,
  ): Promise<void> {
    const settings = await this.getSettings();
    const apiKey = this.decryptSecret(settings?.smsApiKey);
    const sender =
      this.configService.get<string>("SMS_SENDER") || "10004346";

    if (!apiKey) {
      throw new Error("ع©ظ„غŒط¯ API ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ط¯ط± طھظ†ط¸غŒظ…ط§طھ ظˆط§ط±ط¯ ظ†ط´ط¯ظ‡ ط§ط³طھ.");
    }

    const result = await this.postForm(
      `https://api.kavenegar.com/v1/${apiKey}/sms/send.json`,
      {
        receptor: phone,
        sender,
        message,
      },
    );

    let parsed: any;

    try {
      parsed = JSON.parse(result);
    } catch {
      throw new Error("ظ¾ط§ط³ط® ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ظ‚ط§ط¨ظ„ ط®ظˆط§ظ†ط¯ظ† ظ†غŒط³طھ.");
    }

    if (parsed?.return?.status !== 200) {
      this.logger.error("Kavenegar rejected the SMS request.");
      throw new Error("ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ط¯ط±ط®ظˆط§ط³طھ ط§ط±ط³ط§ظ„ ظ¾غŒط§ظ…ع© ط±ط§ ظ†ظ¾ط°غŒط±ظپطھ.");
    }

    this.logger.log("SMS request accepted by Kavenegar.");
  }

  private async sendKavenegarVerification(
    phone: string,
    template: string,
    token: string,
  ): Promise<void> {
    const settings = await this.getSettings();
    const apiKey = this.decryptSecret(settings?.smsApiKey);

    if (!apiKey) {
      throw new Error("ع©ظ„غŒط¯ API ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ط¯ط± طھظ†ط¸غŒظ…ط§طھ ظˆط§ط±ط¯ ظ†ط´ط¯ظ‡ ط§ط³طھ.");
    }

    const result = await this.postForm(
      `https://api.kavenegar.com/v1/${apiKey}/verify/lookup.json`,
      {
        receptor: phone,
        token,
        template,
      },
    );

    let parsed: any;

    try {
      parsed = JSON.parse(result);
    } catch {
      throw new Error("ظ¾ط§ط³ط® ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ظ‚ط§ط¨ظ„ ط®ظˆط§ظ†ط¯ظ† ظ†غŒط³طھ.");
    }

    if (parsed?.return?.status !== 200) {
      this.logger.error("Kavenegar rejected the verification request.");
      throw new Error("ع©ط§ظˆظ‡â€Œظ†ع¯ط§ط± ط§ط±ط³ط§ظ„ ع©ط¯ طھط£غŒغŒط¯ ط±ط§ ظ†ظ¾ط°غŒط±ظپطھ.");
    }

    this.logger.log("Verification request accepted by Kavenegar.");
  }

  private async getProviderName(): Promise<string> {
    const settings = await this.getSettings();

    return (
      settings?.smsProvider ||
      this.configService.get<string>("SMS_PROVIDER") ||
      "console"
    ).toLowerCase();
  }

  async sendOtp(phone: string, code: string): Promise<void> {
    const provider = await this.getProviderName();

    if (provider === "melipayamak") {
      const settings = await this.getSettings();
      const bodyId = settings?.melipayamakOtpBodyId || "";

      await this.sendMelipayamakPattern(phone, bodyId, [code]);
      return;
    }

    if (provider === "kavenegar") {
      const settings = await this.getSettings();
      const template =
        settings?.orderSmsTemplate ||
        this.configService.get<string>("SMS_OTP_TEMPLATE") ||
        "";

      if (template) {
        await this.sendKavenegarVerification(phone, template, code);
      } else {
        const siteName =
          this.configService.get<string>("SITE_NAME") || "ظپط±ظˆط´ع¯ط§ظ‡ ظ…ظ†";

        await this.sendKavenegar(
          phone,
          `ع©ط¯ طھط§غŒغŒط¯ ${siteName}: ${code}`,
        );
      }

      return;
    }

    if (provider === "console") {
      this.logger.warn(`[SMS DEV] OTP requested for ${phone}: ${code}`);
      return;
    }

    throw new Error(`ط§ط±ط§ط¦ظ‡â€Œط¯ظ‡ظ†ط¯ظ‡ ظ¾غŒط§ظ…ع© ظ¾ط´طھغŒط¨ط§ظ†غŒ ظ†ظ…غŒâ€Œط´ظˆط¯: ${provider}`);
  }

  async sendVerificationCode(
    phone: string,
    code: string,
    template = "registerverify",
  ): Promise<void> {
    const provider = await this.getProviderName();

    if (provider === "melipayamak") {
      const settings = await this.getSettings();
      const bodyId = settings?.melipayamakOtpBodyId || "";

      await this.sendMelipayamakPattern(phone, bodyId, [code]);
      return;
    }

    if (provider === "kavenegar") {
      await this.sendKavenegarVerification(phone, template, code);
      return;
    }

    if (provider === "console") {
      this.logger.warn(
        `[SMS DEV] Verification requested for ${phone}; template: ${template}`,
      );
      return;
    }

    throw new Error(`ط§ط±ط§ط¦ظ‡â€Œط¯ظ‡ظ†ط¯ظ‡ ظ¾غŒط§ظ…ع© ظ¾ط´طھغŒط¨ط§ظ†غŒ ظ†ظ…غŒâ€Œط´ظˆط¯: ${provider}`);
  }

  async sendRaw(phone: string, message: string): Promise<void> {
    const provider = await this.getProviderName();

    if (provider === "melipayamak") {
      await this.sendMelipayamak(phone, message);
      return;
    }

    if (provider === "kavenegar") {
      await this.sendKavenegar(phone, message);
      return;
    }

    if (provider === "console") {
      this.logger.log(`[SMS DEV] To: ${phone} â€” ${message}`);
      return;
    }

    throw new Error(`ط§ط±ط§ط¦ظ‡â€Œط¯ظ‡ظ†ط¯ظ‡ ظ¾غŒط§ظ…ع© ظ¾ط´طھغŒط¨ط§ظ†غŒ ظ†ظ…غŒâ€Œط´ظˆط¯: ${provider}`);
  }

  async sendCustomerClubTestSms(
    phone: string,
    message: string,
  ): Promise<{
    accepted: true;
    provider: string;
  }> {
    if (
      this.configService.get<string>("CUSTOMER_CLUB_SMS_TEST_ENABLED") !==
      "true"
    ) {
      throw new Error("ارسال پیامک آزمایشی غیرفعال است.");
    }

    const normalizedPhone = phone?.trim() ?? "";
    const normalizedMessage = message?.trim() ?? "";

    if (!/^\+?[0-9]{8,15}$/.test(normalizedPhone)) {
      throw new Error("شماره موبایل معتبر نیست.");
    }

    if (!normalizedMessage) {
      throw new Error("متن پیامک را وارد کنید.");
    }

    if (normalizedMessage.length > 1000) {
      throw new Error("متن پیامک نباید بیشتر از ۱۰۰۰ کاراکتر باشد.");
    }

    const provider = await this.getProviderName();
    await this.sendRaw(normalizedPhone, normalizedMessage);

    return {
      accepted: true,
      provider,
    };
  }
}
