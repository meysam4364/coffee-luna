import { Test, TestingModule } from "@nestjs/testing";
import { CustomerClubController } from "./customer-club.controller";
import { CustomerClubService } from "./customer-club.service";
import { SmsService } from "../sms/sms.service";

describe("CustomerClubController", () => {
  let controller: CustomerClubController;
  let smsService: { sendCustomerClubTestSms: jest.Mock };

  beforeEach(async () => {
    smsService = {
      sendCustomerClubTestSms: jest.fn().mockResolvedValue({
        accepted: true,
        provider: "melipayamak",
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomerClubController],
      providers: [
        {
          provide: CustomerClubService,
          useValue: {},
        },
        {
          provide: SmsService,
          useValue: smsService,
        },
      ],
    }).compile();

    controller = module.get<CustomerClubController>(CustomerClubController);
  });

  it("delegates the SMS test to SmsService", async () => {
    await expect(controller.sendSmsTest()).resolves.toEqual({
      accepted: true,
      provider: "melipayamak",
    });

    expect(smsService.sendCustomerClubTestSms).toHaveBeenCalledTimes(1);
    expect(smsService.sendCustomerClubTestSms).toHaveBeenCalledWith();
  });
});
