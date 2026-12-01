import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  Length,
  Matches,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ example: "علی" })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: "محمدی" })
  @IsString()
  @IsNotEmpty()
  family!: string;

  @ApiPropertyOptional({ example: "user@example.com" })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: "09121234567" })
  @IsString()
  @IsOptional()
  phone?: string;

@ApiPropertyOptional()
@IsOptional()
@IsString()
password?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  addressTitle?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  receiverName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  province?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  postalCode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  addressText?: string;
  @ApiProperty({ example: "123456" })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  code!: string;
}