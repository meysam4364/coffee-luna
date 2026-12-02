import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CustomerClubService } from "./customer-club.service";
import { CreateCustomerClubRuleDto } from "./dto/create-customer-club-rule.dto";
import { CreateCustomerClubCampaignDto } from "./dto/create-customer-club-campaign.dto";
import { SmsService } from "../sms/sms.service";
import { SendSmsTestDto } from "./dto/send-sms-test.dto";

@ApiTags("Customer Club")
@ApiBearerAuth()
@Controller("admin/customer-club")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SUPER_ADMIN", "ADMIN")
export class CustomerClubController {
  constructor(
  private readonly customerClubService: CustomerClubService,
  private readonly smsService: SmsService,
) {}

  @Get("health")
  @ApiOperation({ summary: "Check Customer Club module" })
  health() {
    return { ok: true, module: "customer-club" };
  }

  @Get("rules")
  @ApiOperation({ summary: "List Customer Club rules" })
  findRules() {
    return this.customerClubService.findRules();
  }

  @Post("rules")
  @ApiOperation({ summary: "Create a Customer Club rule" })
  createRule(@Body() dto: CreateCustomerClubRuleDto) {
    return this.customerClubService.createRule(dto);
  }

  @Patch("rules/:id/active")
  @ApiOperation({ summary: "Activate or deactivate a rule" })
  setRuleActive(
    @Param("id", ParseIntPipe) id: number,
    @Body("isActive") isActive: boolean,
  ) {
    return this.customerClubService.setRuleActive(id, isActive);
  }

  @Get("campaigns")
  @ApiOperation({ summary: "List Customer Club campaigns" })
  findCampaigns() {
    return this.customerClubService.findCampaigns();
  }

  @Post("campaigns")
  @ApiOperation({ summary: "Create a draft campaign" })
  createCampaign(@Body() dto: CreateCustomerClubCampaignDto) {
    return this.customerClubService.createCampaign(dto);
  }

    @Get("campaigns/:id/audience-preview")
  @ApiOperation({ summary: "Preview campaign audience without sending SMS" })
  previewCampaignAudience(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.customerClubService.previewCampaignAudience(id);
  }

  
  @Get("abandoned-cart/queue-preview")
  @ApiOperation({
    summary: "Preview eligible abandoned-cart reminders without sending SMS",
  })
  previewAbandonedCartQueue() {
    return this.customerClubService.previewAbandonedCartQueue();
  }

  
@Post("abandoned-cart/enqueue")
@ApiOperation({
  summary: "Create pending abandoned-cart reminders without sending SMS",
})
enqueueAbandonedCartReminders() {
  return this.customerClubService.enqueueDueAbandonedCartReminders();
}


  @Post("sms-test")
  @ApiOperation({
    summary: "Send a Customer Club test SMS to the specified phone",
  })
  sendSmsTest(@Body() dto: SendSmsTestDto) {
    return this.smsService.sendCustomerClubTestSms(
      dto.phone,
      dto.message,
    );
  }

@Post("campaigns/:id/send")
sendCampaign(@Param("id", ParseIntPipe) id: number) {
  return this.customerClubService.enqueueCampaign(id);
}

@Get("win-back/queue-preview")
@ApiOperation({
  summary: "Preview eligible win-back messages without sending SMS",
})
previewWinBackQueue() {
  return this.customerClubService.previewWinBackQueue();
}


}
