
import { ConfigService } from "@nestjs/config";
import { CustomerClubWorkerService } from "./customer-club-worker.service";
import { CustomerClubService } from "./customer-club.service";
import { SmsService } from "../sms/sms.service";

describe("CustomerClubWorkerService", () => {
  let worker: CustomerClubWorkerService;

  let customerClubService: {
    previewDueSends: jest.Mock;
    claimDueSends: jest.Mock;
    beginClaimedSend: jest.Mock;
    releaseClaim: jest.Mock;
    finalizeClaim: jest.Mock;
    failExhaustedSends: jest.Mock;
    markStaleStartedSendsUnknown: jest.Mock;
  };

  let smsService: {
    sendRaw: jest.Mock;
  };

  let configService: {
    get: jest.Mock;
  };

  beforeEach(() => {
    jest.useFakeTimers();

    customerClubService = {
      previewDueSends: jest.fn().mockResolvedValue({
        count: 0,
        dryRun: true,
        smsSent: false,
        recordsUpdated: false,
      }),
      claimDueSends: jest.fn().mockResolvedValue({
        claimed: 0,
        claimToken: "test-claim",
        messages: [],
        smsSent: false,
      }),
      beginClaimedSend: jest.fn().mockResolvedValue({
        started: true,
        attempts: 1,
        smsSent: false,
      }),
      releaseClaim: jest.fn().mockResolvedValue({
        released: true,
        smsSent: false,
      }),
      finalizeClaim: jest.fn().mockResolvedValue({
        finalized: true,
        status: "SENT",
        smsSent: false,
      }),
      failExhaustedSends: jest.fn().mockResolvedValue(undefined),
      markStaleStartedSendsUnknown: jest.fn().mockResolvedValue(undefined),
    };

    smsService = {
      sendRaw: jest.fn().mockResolvedValue(undefined),
    };

    configService = {
      get: jest.fn().mockReturnValue("false"),
    };

    worker = new CustomerClubWorkerService(
      customerClubService as unknown as CustomerClubService,
      smsService as unknown as SmsService,
      configService as unknown as ConfigService,
    );
  });

  afterEach(() => {
    worker.onModuleDestroy();
    jest.useRealTimers();
  });

  it("previews the queue without sending SMS when disabled", async () => {
    worker.onModuleInit();

    await jest.advanceTimersByTimeAsync(0);

    expect(customerClubService.previewDueSends).toHaveBeenCalledWith(50);
    expect(customerClubService.claimDueSends).not.toHaveBeenCalled();
    expect(smsService.sendRaw).not.toHaveBeenCalled();
  });

  it("does not send when the enabled queue is empty", async () => {
    configService.get.mockReturnValue("true");

    worker.onModuleInit();
    await jest.advanceTimersByTimeAsync(0);

    expect(customerClubService.claimDueSends).toHaveBeenCalledWith(10);
    expect(smsService.sendRaw).not.toHaveBeenCalled();
  });

  it("sends a claimed message and finalizes it as SENT", async () => {
    configService.get.mockReturnValue("true");

    customerClubService.claimDueSends.mockResolvedValue({
      claimed: 1,
      claimToken: "claim-123",
      messages: [
        {
          id: 12,
          phone: "09120000000",
          message: "Authorized test message",
        },
      ],
      smsSent: false,
    });

    worker.onModuleInit();
    await jest.advanceTimersByTimeAsync(0);

    expect(customerClubService.beginClaimedSend).toHaveBeenCalledWith(
      12,
      "claim-123",
    );

    expect(smsService.sendRaw).toHaveBeenCalledWith(
      "09120000000",
      "Authorized test message",
    );

    expect(customerClubService.finalizeClaim).toHaveBeenCalledWith(
      12,
      "claim-123",
      "SENT",
    );
  });

  it("marks the result UNKNOWN if the provider call throws", async () => {
    configService.get.mockReturnValue("true");

    customerClubService.claimDueSends.mockResolvedValue({
      claimed: 1,
      claimToken: "claim-456",
      messages: [
        {
          id: 13,
          phone: "09120000000",
          message: "Authorized test message",
        },
      ],
      smsSent: false,
    });

    smsService.sendRaw.mockRejectedValue(new Error("Provider timeout"));

    worker.onModuleInit();
    await jest.advanceTimersByTimeAsync(0);

    expect(customerClubService.finalizeClaim).toHaveBeenCalledWith(
      13,
      "claim-456",
      "UNKNOWN",
      "Provider timeout",
    );
  });
});
