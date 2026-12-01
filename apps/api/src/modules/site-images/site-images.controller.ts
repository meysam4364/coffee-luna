import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from "@nestjs/common";

import { SiteImagesService } from "./site-images.service";

@Controller("site-images")
export class SiteImagesController {
  constructor(
    private readonly siteImagesService: SiteImagesService,
  ) {}

  @Get()
  findAll() {
    return this.siteImagesService.findAll();
  }

  @Get("active")
  findActive() {
    return this.siteImagesService.findActive();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.siteImagesService.findOne(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.siteImagesService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: any,
  ) {
    return this.siteImagesService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.siteImagesService.remove(id);
  }
}