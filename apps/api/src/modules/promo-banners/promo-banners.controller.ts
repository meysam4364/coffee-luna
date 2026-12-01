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
import { PromoBannersService } from "./promo-banners.service";

@Controller("promo-banners")
export class PromoBannersController {
  constructor(
    private readonly promoBannersService: PromoBannersService,
  ) {}

  @Get()
  findAll() {
    return this.promoBannersService.findAll();
  }

  @Get("active")
  findActive() {
    return this.promoBannersService.findActive();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.promoBannersService.findOne(id);
  }

  @Post()
  create(@Body() dto: any) {
    return this.promoBannersService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: any,
  ) {
    return this.promoBannersService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.promoBannersService.remove(id);
  }
}