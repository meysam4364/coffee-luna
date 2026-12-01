export type Role = "SUPER_ADMIN" | "ADMIN" | "VENDOR" | "CUSTOMER";

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  title: string;
  slug: string;
  description?: string;
  price: string;
  salePrice?: string;
  accountingPrice: string | number | null;
  accountingTaxPercent: string | number | null;
  discountPercent?: number | null;
  discountStartAt?: string | null;
  discountEndAt?: string | null;
  sku?: string;
  stock: number;
  type: "simple" | "variable" | "digital" | "external";
  isActive: boolean;
  images: string[];
  categoryId: number;
  shopId?: number;
  category?: Category;
  shop?: Shop;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentId?: number;
  sortOrder: number;
  children?: Category[];
}

export interface Shop {
  id: number;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  isActive: boolean;
  commission: number;
  ownerId: number;
  owner?: User;
}

export interface Order {
  id: number;
  orderNumber: string;
  subtotal: string;
  shippingCost: string;
  discount: string;
  total: string;
  status: string;
  paymentStatus: string;
  userId: number;
  items: OrderItem[];
  createdAt: string;
}

export interface OrderItem {
  id: number;
  quantity: number;
  price: string;
  total: string;
  productId: number;
  product?: Product;
}

export interface Review {
  id: number;
  rating: number;
  comment?: string;
  isApproved: boolean;
  userId: number;
  productId: number;
  user?: User;
  createdAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  type: "percent" | "fixed";
  value: string;
  minOrder: string;
  maxUses?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
}

export interface Address {
  id: number;
  province: string;
  city: string;
  district?: string;
  street: string;
  postalCode?: string;
  isDefault: boolean;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export * from "./page-builder";
export * from "./iran-provinces";
export interface ProductPriceInput {
  accountingPrice: string | number | null | undefined;
  accountingTaxPercent: string | number | null | undefined;
  discountPercent?: string | number | null;
  discountStartAt?: string | Date | null;
  discountEndAt?: string | Date | null;
}

export interface ProductPriceResult {
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  taxPercent: number;
  taxAmount: number;
  finalPrice: number;
}

export function calculateProductPrice(
  product: ProductPriceInput,
  now: Date = new Date(),
): ProductPriceResult {
  if (
    product.accountingPrice == null ||
    product.accountingPrice === ""
  ) {
    throw new Error("PRODUCT_ACCOUNTING_PRICE_REQUIRED");
  }

  if (
    product.accountingTaxPercent == null ||
    product.accountingTaxPercent === ""
  ) {
    throw new Error("PRODUCT_ACCOUNTING_TAX_REQUIRED");
  }

  const basePrice = Number(product.accountingPrice);
  const taxPercent = Number(product.accountingTaxPercent);

  if (!Number.isFinite(basePrice) || basePrice < 0) {
    throw new Error("INVALID_PRODUCT_ACCOUNTING_PRICE");
  }

  if (
    !Number.isFinite(taxPercent) ||
    taxPercent < 0 ||
    taxPercent > 100
  ) {
    throw new Error("INVALID_PRODUCT_ACCOUNTING_TAX");
  }

  const discountPercent = Number(product.discountPercent ?? 0);

  if (
    !Number.isFinite(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100
  ) {
    throw new Error("INVALID_PRODUCT_DISCOUNT");
  }

  const started =
    !product.discountStartAt ||
    new Date(product.discountStartAt) <= now;

  const notExpired =
    !product.discountEndAt ||
    new Date(product.discountEndAt) >= now;

  const discountActive =
    discountPercent > 0 && started && notExpired;

  const effectiveDiscountPercent = discountActive
    ? discountPercent
    : 0;

  const discountAmount = Math.round(
    (basePrice * effectiveDiscountPercent) / 100,
  );

  const taxableAmount = basePrice - discountAmount;

  const taxAmount = Math.round(
    (taxableAmount * taxPercent) / 100,
  );

  return {
    basePrice,
    discountPercent: effectiveDiscountPercent,
    discountAmount,
    taxableAmount,
    taxPercent,
    taxAmount,
    finalPrice: taxableAmount + taxAmount,
  };
}