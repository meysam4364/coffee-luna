"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import { useCart } from "@/context/CartContext";
import { useWallet } from "@/context/WalletContext";
import dynamic from "next/dynamic";

const MegaMenu = dynamic(() => import("@/components/mega-menu/MegaMenu"), {
  ssr: false,
});

const NotifDropdown = dynamic(() => import("@/components/NotifDropdown"), {
  ssr: false,
});

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface SiteSettings {
  site_name: string;
  site_description: string;
  shop_name?: string;
  shop_logo?: string;
  top_banner_image?: string;
  top_banner_link?: string;
  top_banner_active?: boolean;
  wallet_payment?: string;
}

interface SearchProduct {
  id: number | string;
  name: string;
  slug?: string;
  image?: string;
  price?: number;
}

interface SearchResults {
  products: SearchProduct[];
  categories: Category[];
}

function getFirstValue(...values: unknown[]): unknown {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return undefined;
}

function getProductName(product: any): string {
  return String(
    getFirstValue(
      product?.name,
      product?.title,
      product?.product_name,
      product?.productName,
      product?.label,
      product?.attributes?.name,
      product?.attributes?.title,
    ) || "محصول",
  );
}

function getProductImage(product: any): string | undefined {
  const images = product?.images;

  let imageFromArray: unknown;

  if (Array.isArray(images) && images.length > 0) {
    const first = images[0];

    if (typeof first === "string") {
      imageFromArray = first;
    } else {
      imageFromArray = getFirstValue(
        first?.url,
        first?.src,
        first?.image,
        first?.path,
      );
    }
  }



  const image = getFirstValue(
    product?.image,
    product?.thumbnail,
    product?.thumbnail_url,
    product?.image_url,
    product?.cover,
    product?.cover_image,
    product?.main_image,
    product?.photo,
    product?.photo_url,
    product?.attributes?.image,
    product?.attributes?.thumbnail,
    imageFromArray,
  );

  return typeof image === "string" ? image : undefined;
}

function getProductPrice(product: any): number | undefined {
  const price = getFirstValue(
    product?.salePrice,
    product?.sale_price,
    product?.price,
    product?.final_price,
    product?.selling_price,
    product?.current_price,
    product?.amount,
    product?.variant?.price,
    product?.default_variant?.price,
  );

  const numberPrice =
    typeof price === "number"
      ? price
      : typeof price === "string"
        ? Number(price.replace(/,/g, ""))
        : NaN;

  return Number.isFinite(numberPrice) ? numberPrice : undefined;
}

function getProductId(product: any): number | string | undefined {
  return getFirstValue(
    product?.id,
    product?.product_id,
    product?.productId,
  ) as number | string | undefined;
}

function getProductSlug(product: any): string | undefined {
  const slug = getFirstValue(
    product?.slug,
    product?.product_slug,
    product?.productSlug,
  );

  return typeof slug === "string" && slug.trim() ? slug : undefined;
}

function normalizeProducts(payload: any): SearchProduct[] {
  let products: any[] = [];

  if (Array.isArray(payload)) {
    products = payload;
  } else if (Array.isArray(payload?.products)) {
    products = payload.products;
  } else if (Array.isArray(payload?.data)) {
    products = payload.data;
  } else if (Array.isArray(payload?.results)) {
    products = payload.results;
  } else if (Array.isArray(payload?.items)) {
    products = payload.items;
  } else if (Array.isArray(payload?.data?.products)) {
    products = payload.data.products;
  } else if (Array.isArray(payload?.data?.items)) {
    products = payload.data.items;
  } else if (Array.isArray(payload?.data?.results)) {
    products = payload.data.results;
  }

  return products
    .map((product) => {
      const id = getProductId(product);

      if (id === undefined || id === null) {
        return null;
      }

      return {
        id,
        name: getProductName(product),
        slug: getProductSlug(product),
        image: getProductImage(product),
        price: getProductPrice(product),
      };
    })
    .filter(Boolean) as SearchProduct[];
}

function formatPrice(price?: number) {
  if (price === undefined || price === null) {
    return "";
  }

  return `${price.toLocaleString("fa-IR")} ریال`;
}

export default function Header() {
  const { totalItems: itemCount } = useCart();
  const { balance, loading: walletLoading } = useWallet();

  const [user, setUser] = useState<{ name?: string; email: string ,family :string } | null>(
    null,
  );

  const [categories, setCategories] = useState<Category[]>([]);

  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults>({
    products: [],
    categories: [],
  });

    const [topBanner, setTopBanner] = useState<{
  image: string;
  link: string;
  isActive: boolean;
}>({
  image: "",
  link: "",
  isActive: false,
});

  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const [showCatMenu, setShowCatMenu] = useState(false);
  const [unreadNotif, setUnreadNotif] = useState(0);
  const [showNotif, setShowNotif] = useState(false);

  const [site_description, setSiteName] = useState("فروشگاه");
  const [shopLogo, setShopLogo] = useState("");
const [walletEnabled, setWalletEnabled] = useState(true);
  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);

useEffect(() => {
  api
    .get<Category[]>("/categories")
    .then(setCategories)
    .catch(() => {});

 api
  .get<SiteSettings>("/settings/public")
  .then((settings) => {
    setSiteName(
      settings.shop_name ||
        settings.site_description ||
        "فروشگاه",
    );
setWalletEnabled(settings.wallet_payment !== "false");
    setTopBanner({
      image: settings.top_banner_image || "",
      link: settings.top_banner_link || "",
      isActive: settings.top_banner_active === true,
    });

    setShopLogo(settings.shop_logo || "");
  })
  .catch((error) => {
    console.error("خطا در دریافت تنظیمات:", error);
  });


  const loadUser = async () => {
    try {
      const data = await api.get<any>("/auth/me");
      setUser(data.user ?? data);
    } catch {
      setUser(null);
    }
  };

  void loadUser();

  window.addEventListener("auth:change", loadUser);

  return () => {
    window.removeEventListener("auth:change", loadUser);
  };
}, []);

  useEffect(() => {
    const token = localStorage.getItem("web_token");

    if (!token) {
      setUnreadNotif(0);
      return;
    }

    const fetchNotif = () => {
      api
        .get<{ count: number }>("/notifications/unread-count")
        .then((r) => setUnreadNotif(r.count))
        .catch(() => {});
    };

    fetchNotif();

    const interval = setInterval(fetchNotif, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const query = search.trim();

    if (!query) {
      setSearchResults({
        products: [],
        categories: [],
      });
      setSearchLoading(false);
      return;
    }

    setShowSearchResults(true);
    setSearchLoading(true);

    const currentRequestId = ++requestIdRef.current;

    const timer = setTimeout(async () => {
      try {
        const response = await api.get<any>(
          `/products?search=${encodeURIComponent(query)}&take=8`,
        );

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        const products = normalizeProducts(response);

        const normalizedQuery = query.toLowerCase();

        const matchedCategories = categories
          .filter((category) => {
            const name = category.name?.toLowerCase() || "";

            return (
              name.includes(normalizedQuery) ||
              normalizedQuery.includes(name)
            );
          })
          .slice(0, 5);

        setSearchResults({
          products: products.slice(0, 8),
          categories: matchedCategories,
        });
      } catch {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setSearchResults({
          products: [],
          categories: [],
        });
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, categories]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        !desktopSearchRef.current?.contains(target) &&
        !mobileSearchRef.current?.contains(target)
      ) {
        setShowSearchResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowSearchResults(false);
        setShowCatMenu(false);
        setShowNotif(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const submitSearch = () => {
    const query = search.trim();

    if (!query) return;

    setShowSearchResults(false);

    window.location.href = `/products?search=${encodeURIComponent(query)}`;
  };

  const getProductHref = (product: SearchProduct) => {
    if (product.slug) {
      return `/products/${encodeURIComponent(product.slug)}`;
    }

    return `/products/${encodeURIComponent(String(product.id))}`;
  };

  const getCategoryHref = (category: Category) => {
    return `/category/${category.id}`;
  };

  const SearchDropdown = () => {
    if (!showSearchResults || !search.trim()) {
      return null;
    }

    const hasProducts = searchResults.products.length > 0;
    const hasCategories = searchResults.categories.length > 0;

    return (
      <div
        className="
          absolute right-0 left-0 top-[calc(100%+7px)]
          z-[999]
          max-h-[min(70vh,520px)]
          overflow-y-auto
          rounded-2xl
          border border-[var(--dk-border)]
          bg-white
          shadow-[0_15px_50px_rgba(0,0,0,0.14)]
        "
        dir="rtl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {searchLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-7 text-sm text-[var(--dk-text-light)]">
            <span
              className="
                h-4 w-4 animate-spin rounded-full
                border-2 border-[var(--dk-border)]
                border-t-[var(--dk-primary)]
              "
            />

            در حال جستجو...
          </div>
        ) : !hasProducts && !hasCategories ? (
          <div className="px-5 py-8 text-center">
            <div className="mb-2 text-2xl">🔍</div>

            <p className="text-sm font-medium text-[var(--dk-text)]">
              نتیجه‌ای پیدا نشد
            </p>

            <p className="mt-1 text-xs text-[var(--dk-text-light)]">
              عبارت دیگری را امتحان کنید
            </p>
          </div>
        ) : (
          <>
            {hasCategories && (
              <div className="border-b border-[var(--dk-border)] px-2 py-3">
                <div className="mb-2 px-3 text-[11px] font-bold text-[var(--dk-text-light)]">
                  دسته‌بندی‌ها
                </div>

                <div className="space-y-1">
                  {searchResults.categories.map((category) => (
                    <Link
                      key={category.id}
                      href={getCategoryHref(category)}
                      onClick={() => {
                        setShowSearchResults(false);
                        setSearch("");
                      }}
                      className="
                        flex min-h-11 items-center gap-3
                        rounded-xl px-3 py-2.5
                        text-sm text-[var(--dk-text)]
                        transition-colors
                        hover:bg-[var(--dk-bg)]
                        active:bg-[var(--dk-bg)]
                      "
                    >
                      <span
                        className="
                          flex h-9 w-9 shrink-0 items-center justify-center
                          rounded-lg
                          bg-[var(--dk-bg)]
                          text-[var(--dk-primary)]
                        "
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 6h16M4 12h16M4 18h16"
                          />
                        </svg>
                      </span>

                      <span className="min-w-0 flex-1 truncate font-medium">
                        {category.name}
                      </span>

                      <svg
                        className="h-4 w-4 shrink-0 text-[var(--dk-text-light)]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {hasProducts && (
              <div className="px-2 py-3">
                <div className="mb-2 px-3 text-[11px] font-bold text-[var(--dk-text-light)]">
                  محصولات
                </div>

                <div className="space-y-1">
                  {searchResults.products.map((product) => {
                    const image = product.image
                      ? mediaUrl(product.image)
                      : "";

                    return (
                      <Link
                        key={product.id}
                        href={getProductHref(product)}
                        onClick={() => {
                          setShowSearchResults(false);
                          setSearch("");
                        }}
                        className="
                          flex min-h-[68px] items-center gap-3
                          rounded-xl px-2.5 py-2
                          transition-colors
                          hover:bg-[var(--dk-bg)]
                          active:bg-[var(--dk-bg)]
                        "
                      >
                        <div
                          className="
                            flex h-14 w-14 shrink-0
                            items-center justify-center
                            overflow-hidden
                            rounded-xl
                            border border-[var(--dk-border)]
                            bg-white
                          "
                        >
                          {image ? (
                            <img
                              src={image}
                              alt={product.name}
                              className="h-full w-full object-contain"
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <svg
                              className="h-6 w-6 text-[var(--dk-text-light)]"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M20 7l-8-4-8 4m16 0v10l-8 4-8-4V7m16 0l-8 4m0 0L4 7m8 4v10"
                              />
                            </svg>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div
                            className="
                              line-clamp-2
                              text-[13px] font-medium
                              leading-6
                              text-[var(--dk-text)]
                            "
                          >
                            {product.name}
                          </div>

                          {product.price !== undefined && (
                            <div className="mt-1 text-xs font-bold text-[var(--dk-primary)]">
                              {formatPrice(product.price)}
                            </div>
                          )}
                        </div>

                        <svg
                          className="h-4 w-4 shrink-0 text-[var(--dk-text-light)]"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 19l-7-7 7-7"
                          />
                        </svg>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={submitSearch}
              className="
                sticky bottom-0
                flex min-h-12 w-full items-center justify-center gap-2
                border-t border-[var(--dk-border)]
                bg-[var(--dk-bg)]
                px-4 py-3
                text-xs font-bold
                text-[var(--dk-primary)]
                transition-colors
                hover:bg-white
                active:bg-white
              "
            >
              <span className="truncate">
                مشاهده همه نتایج برای «{search.trim()}»
              </span>

              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          </>
        )}
      </div>
    );
  };

  return (
  <>
    {/* بنر تبلیغاتی بالای هدر */}
    {topBanner.isActive && topBanner.image && (
      <div className="w-full overflow-hidden bg-white">
        {topBanner.link ? (
          <Link
            href={topBanner.link}
            className="block w-full"
          >
            <img
              src={mediaUrl(topBanner.image)}
              alt="بنر تبلیغاتی"
              className="block h-auto max-h-[180px] w-full object-contain"
            />
          </Link>
        ) : (
          <img
            src={mediaUrl(topBanner.image)}
            alt="بنر تبلیغاتی"
            className="block h-auto max-h-[180px] w-full object-contain"
          />
        )}
      </div>
    )}

    <header
  dir="rtl"
  className="
    sticky top-0 z-[100]
    w-full
    border-b border-[var(--dk-border)]
    bg-white/95
    backdrop-blur-md
  "
>

      {/* =========================================================
          DESKTOP
      ========================================================== */}

      <div className="hidden md:block">
        <div className="dk-container">
          <div className="flex h-[72px] items-center gap-5">
            {/* Logo */}
            <Link
              href="/"
              aria-label="صفحه اصلی"
              className="flex shrink-0 items-center transition-opacity hover:opacity-80"
            >
              {shopLogo ? (
                <img
                  src={mediaUrl(shopLogo)}
                  alt={site_description}
                  className="h-11 w-auto max-w-[170px] object-contain"
                />
              ) : (
                <span
                  className="text-xl font-extrabold tracking-tight"
                  style={{ color: "var(--dk-primary)" }}
                >
                  {site_description.split(" ")[0] || "فروشگاه"}
                </span>
              )}
            </Link>

            {/* Desktop Search */}
            <div
              ref={desktopSearchRef}
              className="relative min-w-0 flex-1"
            >
              <form
                action="/products"
                method="GET"
                onSubmit={(event) => {
                  if (!search.trim()) {
                    event.preventDefault();
                    return;
                  }

                  setShowSearchResults(false);
                }}
                className="relative"
              >
                <input
                  name="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onFocus={() => {
                    if (search.trim()) {
                      setShowSearchResults(true);
                    }
                  }}
                  placeholder="جستجوی محصول، برند یا دسته‌بندی..."
                  aria-label="جستجوی محصول"
                  autoComplete="off"
                  className="
                    h-11 w-full rounded-xl
                    border border-transparent
                    bg-[var(--dk-bg)]
                    pr-11 pl-4
                    text-sm text-[var(--dk-text)]
                    placeholder:text-[var(--dk-text-light)]
                    outline-none
                    transition-all
                    focus:border-[var(--dk-primary)]
                    focus:bg-white
                    focus:ring-4
                    focus:ring-[var(--dk-primary)]/10
                  "
                />

                <svg
                  className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dk-text-light)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </form>

              <SearchDropdown />
            </div>

            {/* Desktop Actions */}
            <div className="flex shrink-0 items-center gap-1">
              {user ? (
                <Link
                  href="/panel"
                  className="group flex items-center gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--dk-bg)]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--dk-bg)]">
                    <svg
                      className="h-5 w-5 text-[var(--dk-text-light)]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </span>

                  <span className="hidden max-w-[110px] lg:block">
                    <span className="block text-[10px] text-[var(--dk-text-light)]">
                      حساب کاربری
                    </span>

                    <span className="block truncate text-xs font-semibold text-[var(--dk-text)]">
                      {[user.name, user.family].filter(Boolean).join(" ") || user.email}
                    </span>
                  </span>
                </Link>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex items-center gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--dk-bg)]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--dk-bg)]">
                    <svg
                      className="h-5 w-5 text-[var(--dk-text-light)]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </span>

                  <span className="hidden lg:block">
                    <span className="block text-[10px] text-[var(--dk-text-light)]">
                      حساب کاربری
                    </span>

                    <span className="block text-xs font-semibold text-[var(--dk-text)]">
                      ورود / ثبت‌نام
                    </span>
                  </span>
                </Link>
              )}

              {user && walletEnabled && (
                <Link
                  href="/panel/wallet"
                  className="hidden items-center gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--dk-bg)] lg:flex"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-yellow-50">
                    <svg
                      className="h-5 w-5 text-yellow-500"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M21 18v1a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v1h-9a2 2 0 00-2 2v8a2 2 0 002 2h9zm-9-2h10V8H12v8zm2-6h4v4h-4v-4z" />
                    </svg>
                  </span>

                  <span>
                    <span className="block text-[10px] text-[var(--dk-text-light)]">
                      موجودی کیف پول
                    </span>

                    <span className="block text-xs font-bold text-[var(--dk-text)]">
                      {walletLoading
                        ? "..."
                        : `${balance.toLocaleString("fa-IR")} ریال`}
                    </span>
                  </span>
                </Link>
              )}

              {user && walletEnabled && (
  <span className="mx-1 h-8 w-px bg-[var(--dk-border)]" />
)}

              {user && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowNotif(!showNotif)}
                    aria-label="اعلان‌ها"
                    aria-expanded={showNotif}
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[var(--dk-bg)]"
                  >
                    <svg
                      className="h-5 w-5 text-[var(--dk-text-light)]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                      />
                    </svg>

                    {unreadNotif > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white" style={{ background: "var(--dk-primary)" }}>
                        {unreadNotif > 99 ? "99+" : unreadNotif}
                      </span>
                    )}
                  </button>

                  {showNotif && (
                    <div className="absolute left-0 top-12 z-[110]">
                      <NotifDropdown
                        onClose={() => setShowNotif(false)}
                      />
                    </div>
                  )}
                </div>
              )}

              <Link
                href="/cart"
                aria-label="سبد خرید"
                className="relative flex h-10 items-center gap-2 rounded-xl px-3 transition-colors hover:bg-[var(--dk-bg)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--dk-bg)]">
                  <svg
                    className="h-5 w-5"
                    style={{ color: "var(--dk-primary)" }}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
                    />
                  </svg>
                </span>

                {itemCount > 0 && (
                  <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white" style={{ background: "var(--dk-primary)" }}>
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}

                <span className="hidden text-xs font-semibold text-[var(--dk-text)] lg:block">
                  سبد خرید
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--dk-border)]">
          <div className="dk-container">
            <nav className="flex h-12 items-center gap-1">
              <button
                type="button"
                onClick={() => setShowCatMenu(!showCatMenu)}
                aria-expanded={showCatMenu}
                className={`
                  flex items-center gap-2 rounded-lg px-4 py-2
                  text-xs font-semibold transition-colors
                  ${
                    showCatMenu
                      ? "bg-[var(--dk-primary)] text-white"
                      : "text-[var(--dk-text)] hover:bg-[var(--dk-bg)]"
                  }
                `}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>

                دسته‌بندی محصولات

                <svg
                  className={`h-3.5 w-3.5 transition-transform ${
                    showCatMenu ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              <span className="mx-2 h-5 w-px bg-[var(--dk-border)]" />

              <Link
                href="/products"
                className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--dk-text-light)] transition-colors hover:bg-[var(--dk-bg)] hover:text-[var(--dk-primary)]"
              >
                همه محصولات
              </Link>

              <Link
                href="/special-offers"
                className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[var(--dk-text-light)] transition-colors hover:bg-[var(--dk-bg)] hover:text-[var(--dk-primary)]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: "var(--dk-primary)" }}
                />
                پیشنهادهای ویژه
              </Link>

              <Link
                href="/blog"
                className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--dk-text-light)] transition-colors hover:bg-[var(--dk-bg)] hover:text-[var(--dk-primary)]"
              >
                وبلاگ
              </Link>

              <Link
                href="/about"
                className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--dk-text-light)] transition-colors hover:bg-[var(--dk-bg)] hover:text-[var(--dk-primary)]"
              >
                درباره ما
              </Link>

              <Link
                href="/contact"
                className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--dk-text-light)] transition-colors hover:bg-[var(--dk-bg)] hover:text-[var(--dk-primary)]"
              >
                تماس با ما
              </Link>
            </nav>
          </div>
        </div>

        <div className="relative">
          <MegaMenu
            isOpen={showCatMenu}
            onClose={() => setShowCatMenu(false)}
          />
        </div>
      </div>


{/* =========================================================
    MOBILE HEADER
========================================================== */}

<div className="md:hidden bg-white">

  {/* Row 1: Logo + Wallet */}
  <div className="px-4">
    <div className="relative flex h-14 items-center justify-between">



      {/* Center Logo */}
      <Link
        href="/"
        aria-label="صفحه اصلی"
        className="absolute left-1/2 flex max-w-[65%] -translate-x-1/2 items-center justify-center"
      >
        {shopLogo ? (
          <img
            src={mediaUrl(shopLogo)}
            alt={site_description}
            className="h-9 max-w-[150px] object-contain"
          />
        ) : (
          <span
            className="truncate text-lg font-extrabold"
            style={{ color: "var(--dk-primary)" }}
          >
            {site_description.split(" ")[0] || "فروشگاه"}
          </span>
        )}
      </Link>



    </div>
  </div>

  {/* Row 2: Search + Account + Notifications + Cart */}
  <div className="px-3 pb-3">
    <div className="flex items-center gap-2">

      {/* Search */}
      <div
        ref={mobileSearchRef}
        className="relative min-w-0 flex-1"
      >
        <form
          action="/products"
          method="GET"
          onSubmit={(event) => {
            if (!search.trim()) {
              event.preventDefault();
              return;
            }

            setShowSearchResults(false);
          }}
          className="relative"
        >
          <input
            name="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={() => {
              if (search.trim()) {
                setShowSearchResults(true);
              }
            }}
            placeholder="جستجوی محصولات..."
            aria-label="جستجوی محصول"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-10 pl-8 text-sm outline-none transition focus:border-[var(--dk-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--dk-primary)]/10"
          />

          {/* Search Icon */}
          <svg
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>

          {/* Clear Search */}
          {search.trim() && (
            <button
              type="button"
              aria-label="پاک کردن جستجو"
              onClick={() => {
                setSearch("");
                setShowSearchResults(false);
              }}
              className="absolute left-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-xl text-zinc-400 active:bg-zinc-200"
            >
              ×
            </button>
          )}
        </form>

        <SearchDropdown />
      </div>

      {/* Account */}
      <Link
        href={user ? "/panel" : "/auth/login"}
        aria-label="حساب کاربری"
        className="relative flex h-11 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-50 text-zinc-700 active:scale-95"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      </Link>

      {/* Notifications */}
      {user && (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowNotif((prev) => !prev)}
            aria-label="اعلان‌ها"
            aria-expanded={showNotif}
            className="relative flex h-11 w-10 items-center justify-center rounded-xl bg-zinc-50 text-zinc-700 active:scale-95"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>

            {unreadNotif > 0 && (
              <span
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-bold text-white"
                style={{ background: "var(--dk-primary)" }}
              >
                {unreadNotif > 99 ? "99+" : unreadNotif}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute left-0 top-full z-[110] mt-2 w-[min(320px,calc(100vw-24px))]">
              <NotifDropdown
                onClose={() => setShowNotif(false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Cart */}
      <Link
        href="/cart"
        aria-label="سبد خرید"
        className="relative flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--dk-primary)] active:scale-95"
style={{ backgroundColor: "color-mix(in srgb, var(--dk-primary) 10%, white)" }}
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
          />
        </svg>

        {itemCount > 0 && (
          <span
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-bold text-white"
            style={{ background: "var(--dk-primary)" }}
          >
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        )}
      </Link>

    </div>
  </div>

  {/* Row 3: Quick Links */}
  <div className="border-t border-zinc-100">
    <nav className="scrollbar-hide flex h-11 items-center gap-2 overflow-x-auto px-3">

      <Link
        href="/products"
        className="shrink-0 rounded-full bg-zinc-100 px-3 py-1.5 text-[11px] font-medium text-zinc-700 active:bg-zinc-200"
      >
        همه محصولات
      </Link>

      <Link
        href="/special-offers"
        className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold active:opacity-75"
style={{
  backgroundColor: "color-mix(in srgb, var(--dk-primary) 10%, white)",
  color: "var(--dk-primary)",
}}
      >
        پیشنهادهای ویژه
      </Link>

      <Link
        href="/blog"
        className="shrink-0 rounded-full px-3 py-1.5 text-[11px] text-zinc-600 active:bg-zinc-100"
      >
        وبلاگ
      </Link>

      <Link
        href="/about"
        className="shrink-0 rounded-full px-3 py-1.5 text-[11px] text-zinc-600 active:bg-zinc-100"
      >
        درباره ما
      </Link>

      <Link
        href="/contact"
        className="shrink-0 rounded-full px-3 py-1.5 text-[11px] text-zinc-600 active:bg-zinc-100"
      >
        تماس با ما
      </Link>

    </nav>
  </div>

</div>
       </header>
  </>
);
}