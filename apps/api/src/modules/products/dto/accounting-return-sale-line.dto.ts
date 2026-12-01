import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Min,
} from "class-validator";

export class AccountingReturnSaleLineDto {
  @IsInt()
  @Min(1)
  invoiceNumber: number;

  @IsInt()
  @Min(1)
  referenceNumber: number;

  @IsString()
  @IsNotEmpty()
  productCode: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsString()
  @Matches(/^\d+-\d+$/, {
    message: "description must use colorCode-sizeCode format, e.g. 2-1",
  })
  description: string;
}