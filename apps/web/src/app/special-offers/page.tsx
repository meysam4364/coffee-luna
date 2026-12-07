
"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import {
  faBolt,
  faGift,
  faArrowLeft,
  faRotateRight,
  faTags,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

interface Product {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  images: string[];
  type?: string;
  variants?: { id: number }[];
  category?: {
    id: number;
    name: string;
  };
  averageRating?: number;
  numReviews?: number;
  discountStartAt?: string | null;
  discountEndAt?: string | null;
}

interface ProductsResponse {
  data: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const PAGE_SIZE = 24;

export default function SpecialOffersPage() {
  const { isWishlisted, toggle } = useWishlist();

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const params = new URLSearchParams();

      params.set("hasDiscount", "true");
      params.set("sort", "newest");
      params.set("page", String(page));
      params.set("take", String(PAGE_SIZE));

      const response = await api.get<ProductsResponse>(
        `/products?${params.toString()}`
      );

      setProducts(response.data || []);
      setTotal(response.total || 0);
    } catch (err) {
      console.error("Special offers fetch error:", err);
      setProducts([]);
      setTotal(0);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <main className="min-h-screen pb-16">

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="relative overflow-hidden"
          style={{
            background:
              "linear-gradient(120deg, var(--dk-primary), var(--dk-primary-dark) 65%, var(--dk-secondary))",
          }}
        >
          <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-white/5 blur-2xl" />
          <div className="absolute -bottom-32 left-10 w-80 h-80 rounded-full bg-white/5 blur-3xl" />

          <div className="dk-container relative py-12 md:py-20">
            <div className="max-w-3xl mx-auto text-center text-white">

              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs md:text-sm mb-6">
                <FontAwesomeIcon
                  icon={faBolt}
                  className="text-yellow-300"
                />
                فرصت خرید با قیمت ویژه
              </div>

              <h1 className="text-3xl md:text-5xl font-black leading-tight mb-5">
                پیشنهادهای ویژه
                <span className="block text-yellow-300 mt-2">
                  خرید هوشمندانه‌تر، با قیمت بهتر
                </span>
              </h1>

              <p className="text-sm md:text-base leading-8 text-white/75 max-w-xl mx-auto">
                محصولات منتخب فروشگاه را با تخفیف‌های فعال
                تهیه کنید و فرصت‌های جذاب خرید را از دست ندهید.
              </p>

              <div className="flex flex-wrap justify-center gap-3 mt-8">
                <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-4 py-3">
                  <FontAwesomeIcon
                    icon={faTags}
                    className="text-yellow-300"
                  />
                  <span className="text-sm">
                    تخفیف‌های فعال
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-4 py-3">
                  <FontAwesomeIcon
                    icon={faGift}
                    className="text-yellow-300"
                  />
                  <span className="text-sm">
                    خرید با قیمت مناسب
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="dk-container mt-10">

        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: "var(--dk-primary)",
                  color: "white",
                }}
              >
                <FontAwesomeIcon icon={faBolt} />
              </span>

              <h2 className="text-xl md:text-2xl font-black text-[var(--dk-text)]">
                محصولات تخفیف‌دار
              </h2>
            </div>

            <p className="text-sm text-[var(--dk-text-light)]">
              بهترین فرصت‌های خرید با تخفیف فعال
            </p>
          </div>

          {!loading && !error && (
            <div
              className="rounded-xl px-4 py-2 text-sm font-semibold"
              style={{
                background: "var(--dk-bg)",
                color: "var(--dk-primary)",
              }}
            >
              {total.toLocaleString("fa-IR")} محصول
            </div>
          )}

        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, index) => (
              <div
                key={index}
                className="dk-card p-3 animate-pulse"
              >
                <div className="aspect-square rounded-xl bg-[var(--dk-bg)] mb-4" />
                <div className="h-3 bg-[var(--dk-bg)] rounded-full w-4/5 mb-3" />
                <div className="h-3 bg-[var(--dk-bg)] rounded-full w-2/3 mb-4" />
                <div className="h-8 bg-[var(--dk-bg)] rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="dk-card text-center py-16 px-5">
            <div className="text-4xl mb-4">!</div>

            <h3 className="font-bold text-lg text-[var(--dk-text)] mb-2">
              دریافت پیشنهادها با مشکل مواجه شد
            </h3>

            <p className="text-sm text-[var(--dk-text-light)] mb-6">
              لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.
            </p>

            <button
              onClick={fetchProducts}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm text-white"
              style={{ background: "var(--dk-primary)" }}
            >
              <FontAwesomeIcon icon={faRotateRight} />
              تلاش مجدد
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && products.length === 0 && (
          <div className="dk-card text-center py-16 px-5">
            <div
              className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-5"
              style={{ background: "var(--dk-bg)" }}
            >
              <FontAwesomeIcon
                icon={faGift}
                className="text-3xl text-[var(--dk-text-light)]"
              />
            </div>

            <h3 className="font-bold text-lg text-[var(--dk-text)] mb-2">
              فعلاً پیشنهاد ویژه‌ای نداریم
            </h3>

            <p className="text-sm text-[var(--dk-text-light)] mb-6">
              به‌زودی محصولات جدیدی با تخفیف ویژه ارائه می‌شوند.
            </p>

            <a
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm text-white"
              style={{ background: "var(--dk-primary)" }}
            >
              مشاهده همه محصولات
              <FontAwesomeIcon icon={faArrowLeft} />
            </a>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  wishlisted={isWishlisted(product.id)}
                  onToggleWishlist={() => toggle(product.id)}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-10 h-10 rounded-lg border border-[var(--dk-border)] disabled:opacity-30"
                  aria-label="صفحه قبل"
                >
                  ›
                </button>

                <span className="text-sm text-[var(--dk-text)] px-3">
                  صفحه {page.toLocaleString("fa-IR")} از{" "}
                  {totalPages.toLocaleString("fa-IR")}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={page === totalPages}
                  className="w-10 h-10 rounded-lg border border-[var(--dk-border)] disabled:opacity-30"
                  aria-label="صفحه بعد"
                >
                  ‹
                </button>

              </div>
            )}
          </>
        )}

      </section>
    </main>
  );
}
