import {
  IsBoolean,
  IsNumber,
  Min,
} from "class-validator";

export class UpdateProvinceShippingRateDto {
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(0)
  price: number;

  @IsBoolean()
  isActive: boolean;
}