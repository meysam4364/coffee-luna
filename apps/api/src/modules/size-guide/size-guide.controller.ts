import {
  Controller,
  Get,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from "@nestjs/common";

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from "@nestjs/swagger";

import { SizeGuideService } from "./size-guide.service";
import {
  SaveSizeGuideDto,
  UpdateSizeGuideStatusDto,
} from "./dto/size-guide.dto";

import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@ApiTags("Size Guide")
@Controller("size-guide")
export class SizeGuideController {
  constructor(private readonly sizeGuideService: SizeGuideService) {}

  // فهرست محصولات در پنل مدیریت
  @Get("admin/products")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List products and their size guide status" })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  @ApiQuery({ name: "search", required: false })
  @ApiQuery({
    name: "status",
    required: false,
    description: "active, inactive, none",
  })
  async getAdminProducts(@Query() query: any) {
    return this.sizeGuideService.getAdminProducts(query);
  }

  // دریافت راهنمای یک محصول در پنل
  @Get("admin/:productId")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get product size guide for admin" })
  async getAdminSizeGuide(
    @Param("productId", ParseIntPipe) productId: number,
  ) {
    return this.sizeGuideService.getAdminSizeGuide(productId);
  }

  // ایجاد یا ذخیره تغییرات جدول
  @Put("admin/:productId")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create or update product size guide" })
  async saveSizeGuide(
    @Param("productId", ParseIntPipe) productId: number,
    @Body() dto: SaveSizeGuideDto,
  ) {
    return this.sizeGuideService.saveSizeGuide(productId, dto);
  }

  // فعال یا غیرفعال کردن جدول
  @Patch("admin/:productId/status")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update size guide active status" })
  async updateStatus(
    @Param("productId", ParseIntPipe) productId: number,
    @Body() dto: UpdateSizeGuideStatusDto,
  ) {
    return this.sizeGuideService.updateStatus(productId, dto.isActive);
  }

  // حذف جدول
  @Delete("admin/:productId")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete product size guide" })
  async deleteSizeGuide(
    @Param("productId", ParseIntPipe) productId: number,
  ) {
    return this.sizeGuideService.deleteSizeGuide(productId);
  }

  // دریافت عمومی برای صفحه محصول فروشگاه
  @Get("public/:slug")
  @ApiOperation({ summary: "Get active product size guide by product slug" })
  async getPublicSizeGuide(@Param("slug") slug: string) {
    return this.sizeGuideService.getPublicSizeGuide(slug);
  }
}