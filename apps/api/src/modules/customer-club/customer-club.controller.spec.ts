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
        provider: "console",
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

  it("passes the supplied phone and message to SmsService", async () => {
    const dto = {
      phone: "09123456789",
      message: "پیام آزمایشی",
    };

    await expect(controller.sendSmsTest(dto)).resolves.toEqual({
      accepted: true,
      provider: "console",
    });

    expect(smsService.sendCustomerClubTestSms).toHaveBeenCalledTimes(1);
    expect(smsService.sendCustomerClubTestSms).toHaveBeenCalledWith(
      dto.phone,
      dto.message,
    );
  });
});