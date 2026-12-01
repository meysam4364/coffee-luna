import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import {
  ApiProperty,
  ApiPropertyOptional,
} from "@nestjs/swagger";


export class CreateCustomerClubRuleDto {
  @ApiProperty({ enum: ["ABANDONED_CART", "WIN_BACK"] })
  @IsString()
  @IsIn(["ABANDONED_CART", "WIN_BACK"])
  type: string;

  @ApiProperty({ example: "یادآوری سبد خرید" })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ example: 4, minimum: 1 })
  @IsInt()
  @Min(1)
  delayDays: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  stepOrder?: number;

  @ApiProperty({
    example: "سلام {{name}}، سبد خرید شما هنوز منتظر شماست.",
  })
  @IsString()
  @MaxLength(1000)
  messageTemplate: string;

  @ApiPropertyOptional({ enum: ["percent", "fixed"] })
  @IsOptional()
  @IsString()
  @IsIn(["percent", "fixed"])
  couponType?: string;

  @ApiPropertyOptional({ example: 10, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  couponValue?: number;

  @ApiPropertyOptional({ example: 500000, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  couponMinOrder?: number;

  @ApiPropertyOptional({ example: 2000000, minimum: 0 })
@IsOptional()
@IsNumber()
@Min(0)
couponMaxOrder?: number;

@ApiPropertyOptional({ example: 100000, minimum: 0 })
@IsOptional()
@IsNumber()
@Min(0)
couponMaxDiscountAmount?: number;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  couponMaxUses?: number;

@ApiPropertyOptional({
  description: "Coupon validity in days. Zero means no expiration.",
  example: 2,
  minimum: 0,
})
@IsOptional()
@Type(() => Number)
@IsInt()
@Min(0)
couponExpiryDays?: number;
}