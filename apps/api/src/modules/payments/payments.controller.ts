import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  Req,
  BadRequestException,
  Res,
} from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { PaymentsService } from "./payments.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import type { Response } from "express";

@ApiTags("Payments")
@Controller("payments")
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Get("gateways")
  @ApiOperation({ summary: "Get available payment gateways" })
  async getGateways() {
    return this.paymentsService.getPaymentGateways();
  }

  @Post("request/:orderId")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Request payment for an order" })
async requestPayment(
  @Param("orderId") orderId: string,
  @Body("gateway") gateway: string,
  @Req() req: any,
) {
  const id = Number(orderId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestException("Invalid order ID");
  }

  return this.paymentsService.requestPayment(
    id,
    gateway,
    req.user.id,
  );
}


  @Post("retry/:orderId")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Retry payment for an existing unpaid order" })
  async retryOrderPayment(
    @Param("orderId") orderId: string,
    @Body("gateway") gateway: string,
    @Req() req: any,
  ) {
    const id = Number(orderId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException("Invalid order ID");
    }

    return this.paymentsService.retryOrderPayment(
      id,
      gateway,
      req.user.id,
    );
  }


  @Get("result")
  @ApiOperation({ summary: "Get payment result using a signed token" })
  async getPaymentResult(@Query("token") token: string) {
    if (!token) {
      throw new BadRequestException("Missing payment result token");
    }

    return this.paymentsService.getPaymentResult(token);
  }

  @Get("zibal/verify")
  @ApiOperation({ summary: "Verify Zibal payment after gateway redirect" })
  async verifyZibal(
    @Query("trackId") trackId: string,
    @Query("nonce") nonce: string,
    @Res() res: Response,
  ) {
    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:3000";

    const target = new URL("/payment/result", frontendUrl);

    try {
      if (!trackId || !nonce) {
        throw new BadRequestException("Invalid Zibal callback");
      }

      // نتیجه پرداخت باید از خود زیبال استعلام شود؛
      // پارامتر success ارسالی مرورگر قابل اعتماد نیست.
      const result = await this.paymentsService.verifyZibalPayment(
        trackId,
        nonce,
      );

     if (result.success !== true) {
  if (typeof result.paymentId === "number") {
    const token = this.paymentsService.createPaymentResultToken(
      result.paymentId,
    );

    target.searchParams.set("token", token);
  } else {
    target.searchParams.set(
      "status",
      result.pending ? "pending" : "unavailable",
    );
  }

  return res.redirect(302, target.toString());
}

      if (typeof result.paymentId !== "number") {
        throw new BadRequestException("Payment ID is missing");
      }

      const token = this.paymentsService.createPaymentResultToken(
        result.paymentId,
      );

      target.searchParams.set("token", token);

      return res.redirect(302, target.toString());
    } catch (error) {
      console.error("Zibal callback verification failed:", error);
      target.searchParams.set("status", "unavailable");
      return res.redirect(302, target.toString());
    }
  }



   @Get("verify")
  @ApiOperation({ summary: "Verify payment after gateway redirect" })
  async verify(
    @Query("Authority") authority: string,
    @Query("Status") status: string,
    @Query("nonce") nonce: string,
    @Res() res: Response,
  ) {
    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:3000";

    try {
      if (!authority || !nonce) {
        throw new BadRequestException("Missing payment parameters");
      }

      const result = await this.paymentsService.verifyPayment(
        authority,
        nonce,
        status,
      );

      if (typeof result.paymentId !== "number") {
  throw new BadRequestException("Payment ID is missing");
}

const token = this.paymentsService.createPaymentResultToken(
  result.paymentId,
);

      const target = new URL("/payment/result", frontendUrl);
      target.searchParams.set("token", token);

      return res.redirect(302, target.toString());
    } catch {
      const target = new URL("/payment/result", frontendUrl);
      target.searchParams.set("status", "unavailable");

      return res.redirect(302, target.toString());
    }
  }
}
