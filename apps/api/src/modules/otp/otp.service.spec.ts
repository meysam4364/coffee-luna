import { OtpService } from "./otp.service";

describe("OtpService", () => {
  let service: OtpService;
  let prisma: any;
  let smsService: any;

  beforeEach(() => {
    prisma = {
      otp: {
        findFirst: jest.fn().mockResolvedValue(null),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({
          id: "otp-test-id",
          phone: "09039023564",
          code: "123456",
          verified: false,
          expiresAt: new Date(Date.now() + 120000),
        }),
      },
    };

    smsService = {
      sendOtp: jest.fn().mockResolvedValue(undefined),
    };

    service = new OtpService(prisma, smsService);
  });

  it("sends OTP and returns its expiry", async () => {
    await expect(service.request("09039023564")).resolves.toEqual({
      expiresIn: 120,
    });

    expect(prisma.otp.create).toHaveBeenCalled();
    expect(smsService.sendOtp).toHaveBeenCalledWith(
      "09039023564",
      expect.any(String),
    );
  });

  it("deletes the new OTP if SMS sending fails", async () => {
    smsService.sendOtp.mockRejectedValue(new Error("SMS failed"));

    await expect(service.request("09039023564")).rejects.toThrow(
      "SMS failed",
    );

    expect(prisma.otp.deleteMany).toHaveBeenNthCalledWith(2, {
      where: { id: "otp-test-id", verified: false },
    });
  });
});
