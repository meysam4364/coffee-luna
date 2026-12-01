import { Type } from "class-transformer";
import { IsInt, IsNumber } from "class-validator";

export class AccountingStockDto {
  @Type(() => Number)
  @IsInt()
  codekala: number;

  @Type(() => Number)
  @IsInt()
  codeanbar: number;

  @Type(() => Number)
  @IsNumber()
  basteh: number;

  @Type(() => Number)
  @IsNumber()
  joz: number;

  @Type(() => Number)
  @IsNumber()
  qty: number;
}