"use client";

import Link from "next/link";
import Header from "@/components/Header";
import { useCart } from "@/context/CartContext";
import { mediaUrl } from "@/lib/media";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShoppingBag, faTrash } from "@fortawesome/free-solid-svg-icons";

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal } = useCart();
  const totalAfterTax = items.reduce((sum, item) => {
  const basePrice = item.couponBasePrice ?? item.price;
  const taxPercent = Number(item.taxPercent ?? 0);

  const itemTax = Math.round(
    (basePrice * item.quantity * taxPercent) / 100
  );

  return sum + item.price * item.quantity;
}, 0);


return (
  <>


    <div className="dk-container py-4 sm:py-6">
      {/* Breadcrumb */}
      <nav className="text-xs text-[var(--dk-text-light)] mb-4 sm:mb-5">
        <Link href="/" className="hover:text-[var(--dk-primary)]">
          خانه
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-[var(--dk-text)]">سبد خرید</span>
      </nav>

      {/* Page title */}
      <div className="flex items-center justify-between mb-5 sm:mb-6">
        <h1 className="text-lg sm:text-xl font-bold">سبد خرید</h1>

        {items.length > 0 && (
          <span className="text-xs sm:text-sm text-[var(--dk-text-light)]">
            {items.reduce((sum, item) => sum + item.quantity, 0)} کالا
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="dk-card text-center py-14 sm:py-20 px-4">
          <FontAwesomeIcon
            icon={faShoppingBag}
            className="text-5xl sm:text-6xl mb-4 text-[var(--dk-text-light)]"
          />

          <p className="text-sm sm:text-base text-[var(--dk-text-light)] mb-6">
            سبد خرید شما خالی است!
          </p>

          <Link
            href="/products"
            className="dk-btn-primary inline-block text-sm"
          >
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* Cart items */}
          <div className="md:col-span-2 space-y-3">
            {items.map((item) => {
              const itemTotal = item.price * item.quantity;
              const key = `${item.productId}-${item.variantId || ""}`;

              return (
                <div
                  key={key}
                  className="dk-card p-3 sm:p-4"
                >
                  {/* Product information */}
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Image */}
                    <Link
                      href={`/products/${item.productId}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[var(--dk-bg)] shrink-0 overflow-hidden"
                    >
                      {item.image ? (
                        <img
                          src={mediaUrl(item.image)}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--dk-text-light)] text-xs">
                          بدون تصویر
                        </div>
                      )}
                    </Link>

                    {/* Title and price */}
                    <div className="flex-1 min-w-0 pt-0.5">
                      <Link
                        href={`/products/${item.productId}`}
                        className="text-sm sm:text-base font-medium line-clamp-2 leading-6 hover:text-[var(--dk-primary)]"
                      >
                        {item.title}
                      </Link>

                      {item.variantName && (
                        <p className="text-xs text-[var(--dk-text-light)] mt-1">
                          {item.variantName}
                        </p>
                      )}

                      <p className="text-sm font-semibold mt-2">
                        {item.price.toLocaleString("fa-IR")}{" "}
                        <span className="text-xs font-normal text-[var(--dk-text-light)]">
                          ریال
                        </span>
                      </p>
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() =>
                        removeItem(item.productId, item.variantId)
                      }
                      aria-label={`حذف ${item.title} از سبد خرید`}
                      className="shrink-0 p-2 -mt-1 -ml-1 rounded-lg text-[var(--dk-text-light)] hover:text-red-500 hover:bg-red-50 transition"
                    >
                      <FontAwesomeIcon
                        icon={faTrash}
                        className="w-4 h-4"
                      />
                    </button>
                  </div>

                  {/* Quantity and item total */}
                  <div className="mt-4 pt-3 border-t border-[var(--dk-border,#eee)] flex items-center justify-between gap-3">
                    {/* Quantity controls */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--dk-text-light)] ml-1">
                        تعداد
                      </span>

                      <div className="flex items-center rounded-xl bg-[var(--dk-bg)] p-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity - 1,
                              item.variantId,
                            )
                          }
                          aria-label="کاهش تعداد"
                          className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-base hover:shadow-sm transition"
                        >
                          −
                        </button>

                        <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
                          {item.quantity.toLocaleString("fa-IR")}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.quantity + 1,
                              item.variantId,
                            )
                          }
                          aria-label="افزایش تعداد"
                          className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-base hover:shadow-sm transition"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Total */}
                    <div className="text-left shrink-0">
                      <p className="text-xs text-[var(--dk-text-light)] mb-1">
                        مبلغ این کالا
                      </p>

                      <p className="text-sm sm:text-base font-bold">
                        {itemTotal.toLocaleString("fa-IR")}{" "}
                        <span className="text-[10px] sm:text-xs font-normal text-[var(--dk-text-light)]">
                          ریال
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order summary */}
          <div>
            <div className="dk-card p-4 sm:p-5 space-y-4 md:sticky md:top-24">
              <h3 className="font-bold text-sm sm:text-base">
                خلاصه سبد خرید
              </h3>

              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--dk-text-light)]">
                  تعداد کالا
                </span>

                <span className="font-medium">
                  {items
                    .reduce((sum, item) => sum + item.quantity, 0)
                    .toLocaleString("fa-IR")}
                </span>
              </div>

              <div className="h-px bg-[var(--dk-border,#eee)]" />

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-[var(--dk-text-light)]">
                  مبلغ کل
                </span>

                <span className="font-bold text-lg">
                  {totalAfterTax.toLocaleString("fa-IR")}{" "}
                  <span className="text-xs font-normal text-[var(--dk-text-light)]">
                    ریال
                  </span>
                </span>
              </div>

              <Link
                href="/checkout"
                className="block w-full text-center dk-btn-primary text-sm"
              >
                ادامه فرایند خرید
              </Link>

              <Link
                href="/products"
                className="block w-full text-center rounded-xl border border-[var(--dk-border,#eee)] py-3 text-sm text-[var(--dk-text-light)] hover:bg-[var(--dk-bg)] transition"
              >
                ادامه خرید
              </Link>

              <p className="text-[11px] leading-5 text-center text-[var(--dk-text-light)]">
                هزینه ارسال در مرحله ثبت سفارش محاسبه می‌شود.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  </>
);
}
