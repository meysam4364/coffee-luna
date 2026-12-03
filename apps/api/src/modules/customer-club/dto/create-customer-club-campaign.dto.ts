import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  IsArray,
  ArrayMaxSize,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCustomerClubCampaignDto {
  @ApiProperty({ example: "کمپین بازگشت مشتریان" })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiProperty({
    example: "سلام {{name}}، برای خرید بعدی شما پیشنهادی داریم.",
  })
  @IsString()
  @MaxLength(1000)
  messageTemplate: string;

  @ApiProperty({
    enum: ["ALL_WITH_PHONE", "NO_PURCHASE", "NOT_PURCHASED_SINCE"],
  })
  @IsString()
  @IsIn(["ALL_WITH_PHONE", "NO_PURCHASE", "NOT_PURCHASED_SINCE"])
  audienceType: string;

  @ApiPropertyOptional({
    description:
      "Audience options; for NOT_PURCHASED_SINCE, use { since: ISO date string }",
    example: { since: "2026-01-01T00:00:00.000Z" },
  })
  @IsOptional()
  @IsObject()
  audienceConfig?: Record<string, unknown>;

   @ApiPropertyOptional({
  type: [String],
  description: "Additional mobile phone numbers for this campaign",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  manualPhones?: string[];
}