import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { SmsService } from "../sms/sms.service";
import * as crypto from "crypto";

@Injectable()
export class OtpService {
  constructor(
    private prisma: PrismaService,
    private smsService: SmsService,
  ) {}

  async request(phone: string): Promise<{ expiresIn: number }> {
    const user = await this.prisma.user.findFirst({
  where: { phone },
});

if (!user) {
  throw new BadRequestException(
    "شماره موبایل وجود ندارد لطفا ابتدا ثبتنام کنید",
  );
}
    const existing = await this.prisma.otp.findFirst({
      where: { phone, verified: false, expiresAt: { gt: new Date() } },
    });
    if (existing) {
      const remaining = Math.ceil(
        (existing.expiresAt.getTime() - Date.now()) / 1000,
      );
      return { expiresIn: remaining };
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);


    await this.prisma.otp.deleteMany({
      where: { phone, verified: false },
    });

    const otp = await this.prisma.otp.create({
      data: { phone, code, expiresAt },
    });

    try {
      await this.smsService.sendOtp(phone, code);
    } catch (error) {
      await this.prisma.otp.deleteMany({
        where: { id: otp.id, verified: false },
      });

      throw error;
    }

    return { expiresIn: 120 };
  }

  async requestRegister(phone: string): Promise<{ expiresIn: number }> {
  const user = await this.prisma.user.findFirst({
    where: { phone },
  });

  if (user) {
    throw new BadRequestException(
      "این شماره موبایل قبلاً ثبت‌نام کرده است",
    );
  }

  const existing = await this.prisma.otp.findFirst({
    where: {
      phone,
      verified: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (existing) {
    const remaining = Math.ceil(
      (existing.expiresAt.getTime() - Date.now()) / 1000,
    );
    return { expiresIn: remaining };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

  await this.prisma.otp.deleteMany({
    where: { phone, verified: false },
  });

  const otp = await this.prisma.otp.create({
    data: { phone, code, expiresAt },
  });

  try {
    await this.smsService.sendOtp(phone, code);
  } catch (error) {
    await this.prisma.otp.deleteMany({
      where: { id: otp.id, verified: false },
    });
    throw error;
  }

  return { expiresIn: 120 };
}

  async verify(phone: string, code: string): Promise<boolean> {
    const otp = await this.prisma.otp.findFirst({
      where: { phone, code, verified: false, expiresAt: { gt: new Date() } },
    });
    if (!otp)
      throw new BadRequestException("کد تأیید نامعتبر یا منقضی شده است");
    await this.prisma.otp.update({
      where: { id: otp.id },
      data: { verified: true },
    });
    return true;
  }
}
