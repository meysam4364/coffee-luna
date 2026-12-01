export interface AccountingProduct {
  code_kala: number;
  name_kala: string;
  barcode_kala?: string | null;

  code_kala_group?: number | null;
  name_kala_group?: string | null;

  code_kala_group2?: number | null;
  code_kala_group3?: number | null;
  name_kala_group2?: string | null;

  qtyinbox_kala?: number | null;

  PriceSale1?: number | null;
  PriceSale2?: number | null;

  pricesale1withtax?: number | null;
  priceboxsale1withtax?: number | null;

  pricesale2withtax?: number | null;
  priceboxsale2withtax?: number | null;

  pricesale3withtax?: number | null;
  priceboxsale3withtax?: number | null;

  pricesale4withtax?: number | null;
  priceboxsale4withtax?: number | null;

  PriceSale3?: number | null;
  PriceSale4?: number | null;
  PriceUser?: number | null;

  arzeshafzodeh?: number | null;
  maleyatkala?: number | null;

  pict_kala1?: string | null;
  pict_kala2?: string | null;

  LastModified?: string | null;
  LastModified2?: string | null;

  frshbsthe?: boolean | null;
  froshclose?: boolean | null;
  DisplayWeb?: boolean | null;

  codevahed_kala?: number | null;

  min_price_kala?: number | null;
  max_price_kala?: number | null;

  code_toledi?: number | null;
  name2_kala?: string | null;
  arzekala?: number | null;
  tolkala?: number | null;
  vazn_kala?: number | null;
  ertefaekala?: number | null;
}

export interface AccountingStockItem {
  codekala: number;
  codeanbar: number;
  basteh: number;
  joz: number;
  qty: number;
}