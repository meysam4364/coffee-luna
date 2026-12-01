import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class SaveSizeGuideDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsArray()
  columns: any[];

  @IsArray()
  rows: any[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSizeGuideStatusDto {
  @IsBoolean()
  isActive: boolean;
}