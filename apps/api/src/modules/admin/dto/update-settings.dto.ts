import {
  IsOptional,
  IsString,
  IsNumber,
  IsDateString,
  Min,
  Max,
  IsBoolean,
} from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  shopName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  shopLogo?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  shopFavicon?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  shopDescription?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  contactPhone?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  contactAddress?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  socialInstagram?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  socialTelegram?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  socialWhatsapp?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  socialBale?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  socialRubika?: string;

    @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  zarinpalMerchant?: string | null;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  zibalMerchant?: string | null;


  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  metaTitle?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  clearZarinpalMerchant?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  clearZibalMerchant?: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  metaDescription?: string;

@IsOptional()
@IsString()
smsProvider?: string;

@IsOptional()
@IsString()
smsApiKey?: string;

@IsOptional()
@IsString()
melipayamakUsername?: string;

@IsOptional()
@IsString()
melipayamakPassword?: string;

@IsOptional()
@IsString()
melipayamakFrom?: string;

@IsOptional()
@IsString()
melipayamakOtpBodyId?: string;

@IsOptional()
@IsString()
orderSmsTemplate?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @ApiPropertyOptional()
  minOrderAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @ApiPropertyOptional()
  taxPercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @ApiPropertyOptional()
  walletBonusPercent?: number;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional()
  walletBonusFromDate?: Date;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional()
  walletBonusToDate?: Date;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  maintenanceMode?: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  maintenanceMessage?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  cacheEnabled?: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  robotsTxt?: string;
}
