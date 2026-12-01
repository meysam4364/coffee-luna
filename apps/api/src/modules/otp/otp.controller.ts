import { Controller, Post, Body } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { IsString, Matches, Length } from "class-validator";
import { OtpService } from "./otp.service";

class RequestOtpDto {
  @IsString()
  @Matches(/^(?:\+98|0098|0)?9\d{9}$/)
  phone: string;
}

class VerifyOtpDto {
  @IsString()
  @Matches(/^(?:\+98|0098|0)?9\d{9}$/)
  phone: string;
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code: string;
}

@ApiTags("OTP")
@Controller("otp")
export class OtpController {
  constructor(private otpService: OtpService) {}

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post("request")
  @ApiOperation({ summary: "Request OTP code sent via SMS" })
  async request(@Body() dto: RequestOtpDto) {
    return this.otpService.request(dto.phone);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
@Post("request-register")
@ApiOperation({ summary: "Request OTP for new user registration" })
async requestRegister(@Body() dto: RequestOtpDto) {
  return this.otpService.requestRegister(dto.phone);
}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("verify")
  @ApiOperation({ summary: "Verify OTP code" })
  async verify(@Body() dto: VerifyOtpDto) {
    return this.otpService.verify(dto.phone, dto.code);
  }
}
