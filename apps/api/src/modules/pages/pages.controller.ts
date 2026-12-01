import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from "@nestjs/common";

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from "@nestjs/swagger";

import { PagesService } from "./pages.service";

import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@ApiTags("Pages")
@Controller()
export class PagesController {
  constructor(
    private readonly pagesService: PagesService
  ) {}

  @Get("pages")
  @ApiOperation({
    summary: "Get all pages",
  })
  async findAll() {
    return this.pagesService.findAll();
  }

  @Get("pages/active")
  @ApiOperation({
    summary: "Get active pages",
  })
  async findActive() {
    return this.pagesService.findActive();
  }

  @Get("pages/slug/:slug")
  @ApiOperation({
    summary: "Get page by slug",
  })
  async findBySlug(
    @Param("slug") slug: string
  ) {
    return this.pagesService.findBySlug(slug);
  }

  @Get("pages/:id")
  async findOne(
    @Param("id") id: string
  ) {
    return this.pagesService.findOne(+id);
  }

  @Post("pages")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  async create(
    @Body() body: any
  ) {
    return this.pagesService.create(body);
  }

  @Put("pages/:id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  async update(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: any
  ) {
    return this.pagesService.update(
      +id,
      body,
      req.user?.id
    );
  }

  @Delete("pages/:id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  async remove(
    @Param("id") id: string
  ) {
    return this.pagesService.remove(+id);
  }
}