
import { SmsService } from "./sms.service";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../common/prisma.service";
import { EncryptionService } from "../settings/encryption.service";

describe("SmsService HTTP handling", () => {
  let service: SmsService;
  let fetchSpy: jest.SpyInstance;
  let prisma: { shopSettings: { findUnique: jest.Mock } };

  beforeEach(() => {
    jest.useFakeTimers();

    prisma = {
      shopSettings: {
        findUnique: jest.fn(),
      },
    };

    service = new SmsService(
      { get: jest.fn() } as unknown as ConfigService,
      prisma as unknown as PrismaService,
      { decrypt: jest.fn() } as unknown as EncryptionService,
    );

    fetchSpy = jest.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("returns the trimmed body on HTTP success", async () => {
    fetchSpy.mockResolvedValue({
      ok: true,
      text: jest.fn().mockResolvedValue("  accepted  "),
    });

    const result = await (service as any).postForm(
      "https://example.invalid/test",
      { message: "hello" },
    );

    expect(result).toBe("accepted");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://example.invalid/test",
      expect.objectContaining({
        method: "POST",
        signal: expect.any(AbortSignal),
      }),
    );
    expect(jest.getTimerCount()).toBe(0);
  });

  it("throws on HTTP failure and clears the timeout", async () => {
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 503,
      text: jest.fn().mockResolvedValue("provider unavailable"),
    });

    await expect(
      (service as any).postForm(
        "https://example.invalid/test",
        { message: "hello" },
      ),
    ).rejects.toThrow("SMS provider HTTP request failed (503).");

    expect(jest.getTimerCount()).toBe(0);
  });


it("aborts the request after 15 seconds", async () => {
  let capturedSignal: AbortSignal | undefined;

  fetchSpy.mockImplementation(
    (_url: string | URL | Request, options?: RequestInit) => {
      capturedSignal = options?.signal as AbortSignal;

      return new Promise((_resolve, reject) => {
        capturedSignal?.addEventListener(
          "abort",
          () => reject(new Error("aborted")),
          { once: true },
        );
      });
    },
  );

  const request = (service as any)
    .postForm("https://example.invalid/test", {
      message: "hello",
    })
    .then(
      (value: string) => ({ value }),
      (error: Error) => ({ error }),
    );

  await jest.advanceTimersByTimeAsync(15_000);

  const result = await request;

  expect(result).toEqual({
    error: expect.objectContaining({
      message:
        "SMS provider request timed out; delivery status may be unknown.",
    }),
  });

  expect(capturedSignal?.aborted).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
});


  describe("assertMelipayamakSuccess", () => {
    it("accepts a valid Melipayamak JSON response", () => {
      expect(() =>
        (service as any).assertMelipayamakSuccess(
          JSON.stringify({ RetStatus: 1, Value: "123456" }),
        ),
      ).not.toThrow();
    });

    
it("accepts a valid JSON response with Value but no RetStatus", () => {
  expect(() =>
    (service as any).assertMelipayamakSuccess(
      JSON.stringify({ Value: "123456" }),
    ),
  ).not.toThrow();
});

it("rejects a JSON response without a valid message ID", () => {
  expect(() =>
    (service as any).assertMelipayamakSuccess(
      JSON.stringify({ RetStatus: 1 }),
    ),
  ).toThrow();

  expect(() =>
    (service as any).assertMelipayamakSuccess(
      JSON.stringify({ Value: "0" }),
    ),
  ).toThrow();
});


    it("rejects a non-success RetStatus", () => {
      expect(() =>
        (service as any).assertMelipayamakSuccess(
          JSON.stringify({
            RetStatus: 2,
            Value: "123456",
            StrRetStatus: "Rejected",
          }),
        ),
      ).toThrow("Melipayamak did not confirm SMS acceptance");
    });

    it("rejects an empty or malformed response", () => {
      expect(() =>
        (service as any).assertMelipayamakSuccess("not-json"),
      ).toThrow();

      expect(() =>
        (service as any).assertMelipayamakSuccess(""),
      ).toThrow();
    });

    it("accepts a plain positive numeric message ID", () => {
      expect(() =>
        (service as any).assertMelipayamakSuccess("123456"),
      ).not.toThrow();
    });

    it("rejects zero and negative plain numeric responses", () => {
      expect(() =>
        (service as any).assertMelipayamakSuccess("0"),
      ).toThrow();

      expect(() =>
        (service as any).assertMelipayamakSuccess("-1"),
      ).toThrow();
    });
  });


  describe("Customer Club SMS test", () => {
    it("rejects when the test flag is disabled", async () => {
      (service as any).configService.get = jest.fn((key: string) =>
        key === "CUSTOMER_CLUB_SMS_TEST_ENABLED" ? "false" : undefined,
      );

      await expect(service.sendCustomerClubTestSms()).rejects.toThrow(
        "Customer Club SMS test is disabled.",
      );

      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("rejects when Melipayamak is not the active provider", async () => {
      (service as any).configService.get = jest.fn((key: string) => {
        const values: Record<string, string> = {
          CUSTOMER_CLUB_SMS_TEST_ENABLED: "true",
          CUSTOMER_CLUB_SMS_TEST_PHONE: "09123456789",
          SMS_PROVIDER: "console",
        };
        return values[key];
      });

      await expect(service.sendCustomerClubTestSms()).rejects.toThrow(
        "Customer Club SMS test requires Melipayamak as the active provider.",
      );

      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("sends only the fixed message to the configured test phone", async () => {
      (service as any).configService.get = jest.fn((key: string) => {
        const values: Record<string, string> = {
          CUSTOMER_CLUB_SMS_TEST_ENABLED: "true",
          CUSTOMER_CLUB_SMS_TEST_PHONE: "09123456789",
          SMS_PROVIDER: "melipayamak",
        };
        return values[key];
      });

      const sendSpy = jest
        .spyOn(service as any, "sendMelipayamak")
        .mockResolvedValue(undefined);

      await expect(service.sendCustomerClubTestSms()).resolves.toEqual({
        accepted: true,
        provider: "melipayamak",
      });

      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(sendSpy).toHaveBeenCalledWith(
        "09123456789",
        "Atlas Shop Customer Club SMS test. No action is required.",
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });


});
