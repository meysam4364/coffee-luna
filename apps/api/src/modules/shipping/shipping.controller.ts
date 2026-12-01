import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ShippingService } from "./shipping.service";
import { UpdateShippingMethodDto } from "./dto/update-shipping-method.dto";
import { UpdateProvinceShippingRateDto } from "./dto/update-province-shipping-rate.dto";

import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@ApiTags("Shipping")
@Controller("shipping")
export class ShippingController {
  constructor(private shippingService: ShippingService) {}

  // -----------------------------
  // Legacy shipping methods
  // -----------------------------

  @Get("methods")
  async getMethods() {
    return this.shippingService.getMethods();
  }

  @Get("methods/all")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get all shipping methods for admin" })
  async getAllMethods() {
    return this.shippingService.getAllMethods();
  }

  @Put("methods/:id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update shipping method" })
  async updateMethod(
    @Param("id") id: string,
    @Body() body: UpdateShippingMethodDto,
  ) {
    return this.shippingService.updateMethod(Number(id), body);
  }

  @Get("methods/default")
  async getDefaultMethod() {
    return this.shippingService.getDefaultMethod();
  }

  @Post("calculate")
  @ApiOperation({ summary: "Calculate legacy shipping cost" })
  async calculate(
    @Body()
    body: {
      method: string;
      subtotal: number;
      weight?: number;
    },
  ) {
    return this.shippingService.calculate(
      body.method,
      body.subtotal,
      body.weight,
    );
  }

  // -----------------------------
  // Province shipping rates
  // -----------------------------

  @Get("province-rates/all")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get shipping rates for all provinces",
  })
  async getAllProvinceRates() {
    return this.shippingService.getAllProvinceRates();
  }

  @Get("province-rates/:province")
  @ApiOperation({
    summary: "Get active shipping rate for a province",
  })
  async getProvinceRate(@Param("province") province: string) {
    return this.shippingService.getProvinceRate(province);
  }

  @Put("province-rates/:province")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create or update province shipping rate",
  })
  async updateProvinceRate(
    @Param("province") province: string,
    @Body() body: UpdateProvinceShippingRateDto,
  ) {
    return this.shippingService.updateProvinceRate(province, body);
  }
}