"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faStar,
  faX,
  faSliders,
  faArrowDownWideShort,
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import { mediaUrl } from "@/lib/media";
import Link from "next/link";

import {
  faMobile,
  faShirt,
  faLaptop,
  faHome,
  faBook,
  faGamepad,
  faFutbol,
  faStethoscope,
} from "@fortawesome/free-solid-svg-icons";

interface Product {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  images: string[];
  category?: {
    id: number;
    name: string;
  };
}

interface Category {
  id: number;
  name: string;
  image?: string | null;
}

const catIcons = [
  faMobile,
  faShirt,
  faLaptop,
  faHome,
  faBook,
  faGamepad,
  faFutbol,
  faStethoscope,
];

const sortOptions = [
  {
    value: "newest",
    label: "جدیدترین",
  },
  {
    value: "best_selling",
    label: "پرفروش‌ترین",
  },
  {
    value: "top_rated",
    label: "بیشترین امتیاز",
  },
  {
    value: "cheapest",
    label: "ارزان‌ترین",
  },
  {
    value: "expensive",
    label: "گران‌ترین",
  },
];

function ProductsContent() {
  const searchParams = useSearchParams();

  const { isWishlisted, toggle } = useWishlist();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(
    searchParams.get("search") || "",
  );

  const [selectedCat, setSelectedCat] = useState(
    searchParams.get("categoryId") || "",
  );

  const [sort, setSort] = useState("newest");

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [hasDiscount, setHasDiscount] = useState(false);
  const [inStock, setInStock] = useState(false);

  const [minRating, setMinRating] = useState(0);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [showFilters, setShowFilters] = useState(false);

  const perPage = 24;

  const selectedCategory = categories.find(
    (c) => String(c.id) === selectedCat,
  );

  /* --------------------------------
     Fetch Products
  -------------------------------- */

  const fetchProducts = useCallback(async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams();

      if (search) {
        params.set("search", search);
      }

      if (selectedCat) {
        params.set("categoryId", selectedCat);
      }

      if (hasDiscount) {
        params.set("hasDiscount", "true");
      }

      if (inStock) {
        params.set("inStock", "true");
      }

      if (minRating > 0) {
        params.set("minRating", String(minRating));
      }

      if (minPrice) {
        params.set("minPrice", minPrice);
      }

      if (maxPrice) {
        params.set("maxPrice", maxPrice);
      }

      params.set("sort", sort);
      params.set("page", String(page));
      params.set("take", String(perPage));

      const data = await api.get<{
        data: Product[];
        total: number;
      }>(`/products?${params.toString()}`);

      setProducts(data.data);
      setTotal(data.total);
    } catch (error) {
      console.error("Products fetch error:", error);
      setProducts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    selectedCat,
    search,
    hasDiscount,
    inStock,
    minRating,
    minPrice,
    maxPrice,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  /* --------------------------------
     Fetch Categories
  -------------------------------- */

  useEffect(() => {
    api
      .get<Category[]>("/categories")
      .then(setCategories)
      .catch((error) => {
        console.error("Categories error:", error);
      });
  }, []);

  /* --------------------------------
     Search Params
  -------------------------------- */

  useEffect(() => {
    const s = searchParams.get("search");

    if (s !== null) {
      setSearch(s);
      setPage(1);
    }
  }, [searchParams]);

  /* --------------------------------
     Helpers
  -------------------------------- */

  const totalPages = Math.ceil(total / perPage);

  const hasAnyFilter =
    Boolean(search) ||
    Boolean(selectedCat) ||
    hasDiscount ||
    inStock ||
    minRating > 0 ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  const clearAllFilters = () => {
    setSearch("");
    setSelectedCat("");
    setHasDiscount(false);
    setInStock(false);
    setMinRating(0);
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
  };

  const clearFilter = (key: string) => {
    setPage(1);

    switch (key) {
      case "search":
        setSearch("");
        break;

      case "category":
        setSelectedCat("");
        break;

      case "discount":
        setHasDiscount(false);
        break;

      case "inStock":
        setInStock(false);
        break;

      case "rating":
        setMinRating(0);
        break;

      case "price":
        setMinPrice("");
        setMaxPrice("");
        break;
    }
  };

  /* --------------------------------
     Filter Tag
  -------------------------------- */

  const FilterTag = ({
    label,
    onRemove,
  }: {
    label: string;
    onRemove: () => void;
  }) => (
    <span
      className="
        inline-flex
        items-center
        gap-2
        rounded-full
        bg-[var(--dk-primary)]/10
        text-[var(--dk-primary)]
        px-3
        py-1.5
        text-xs
        font-medium
      "
    >
      <span className="max-w-[180px] truncate">
        {label}
      </span>

      <button
        type="button"
        onClick={onRemove}
        className="
          flex
          items-center
          justify-center
          w-5
          h-5
          rounded-full
          hover:bg-[var(--dk-primary)]/20
          transition
        "
      >
        <FontAwesomeIcon
          icon={faX}
          className="w-2.5 h-2.5"
        />
      </button>
    </span>
  );

  /* --------------------------------
     Filters Panel
  -------------------------------- */

  const FiltersPanel = () => (
    <div className="space-y-7">

      {/* Category */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-bold text-[var(--dk-text)]">
            دسته‌بندی
          </h4>

          {selectedCat && (
            <button
              type="button"
              onClick={() => {
                setSelectedCat("");
                setPage(1);
              }}
              className="text-[11px] text-[var(--dk-primary)]"
            >
              حذف
            </button>
          )}
        </div>

        <div className="space-y-1 max-h-56 overflow-y-auto scrollbar-hide">
          {categories.map((category) => {
            const active =
              selectedCat === String(category.id);

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setSelectedCat(String(category.id));
                  setPage(1);
                }}
                className={`
                  flex
                  items-center
                  justify-between
                  w-full
                  px-3
                  py-2
                  rounded-xl
                  text-right
                  text-sm
                  transition

                  ${
                    active
                      ? "bg-[var(--dk-primary)] text-white font-semibold"
                      : "text-[var(--dk-text-light)] hover:bg-[var(--dk-bg)]"
                  }
                `}
              >
                <span className="truncate">
                  {category.name}
                </span>

                {active && (
                  <span className="text-xs">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div>
        <h4 className="text-sm font-bold text-[var(--dk-text)] mb-3">
          محدوده قیمت
        </h4>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="حداقل"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="
              w-full
              h-10
              rounded-xl
              bg-[var(--dk-bg)]
              border
              border-transparent
              px-3
              text-xs
              outline-none
              focus:border-[var(--dk-primary)]
              transition
            "
          />

          <input
            type="number"
            placeholder="حداکثر"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="
              w-full
              h-10
              rounded-xl
              bg-[var(--dk-bg)]
              border
              border-transparent
              px-3
              text-xs
              outline-none
              focus:border-[var(--dk-primary)]
              transition
            "
          />
        </div>

        {(minPrice || maxPrice) && (
          <button
            type="button"
            onClick={() => {
              setMinPrice("");
              setMaxPrice("");
              setPage(1);
            }}
            className="
              text-xs
              text-red-500
              mt-2
              hover:underline
            "
          >
            پاک کردن محدوده قیمت
          </button>
        )}
      </div>

      {/* Rating */}
      <div>
        <h4 className="text-sm font-bold text-[var(--dk-text)] mb-3">
          حداقل امتیاز
        </h4>

        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => {
                setMinRating(
                  minRating === star ? 0 : star,
                );
                setPage(1);
              }}
              className={`
                transition
                hover:scale-110
                ${
                  star <= minRating
                    ? "text-amber-400"
                    : "text-zinc-300"
                }
              `}
            >
              <FontAwesomeIcon
                icon={faStar}
                className="w-5 h-5"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Checkboxes */}
      <div className="space-y-4">

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-[var(--dk-text)]">
            فقط کالاهای موجود
          </span>

          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked);
              setPage(1);
            }}
            className="
              w-4
              h-4
              rounded
              accent-[var(--dk-primary)]
            "
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-[var(--dk-text)]">
            فقط کالاهای تخفیف‌دار
          </span>

          <input
            type="checkbox"
            checked={hasDiscount}
            onChange={(e) => {
              setHasDiscount(e.target.checked);
              setPage(1);
            }}
            className="
              w-4
              h-4
              rounded
              accent-[var(--dk-primary)]
            "
          />
        </label>

      </div>
    </div>
  );

  /* --------------------------------
     Page
  -------------------------------- */

  return (
    <div className="min-h-screen bg-[var(--dk-bg)]">

      <div className="dk-container py-5 md:py-7">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-[var(--dk-text-light)] mb-5">
          <Link
            href="/"
            className="hover:text-[var(--dk-primary)] transition"
          >
            خانه
          </Link>

          <FontAwesomeIcon
            icon={faChevronLeft}
            className="w-2.5 h-2.5"
          />

          <span className="text-[var(--dk-text)]">
            {selectedCategory?.name || "محصولات"}
          </span>
        </nav>

        {/* --------------------------------
            Categories
        -------------------------------- */}

        {categories.length > 0 && (
          <section className="mb-8">

            <div className="dk-card overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-5 md:px-7 pt-6 pb-5">

                <div className="flex items-center gap-3">

                  <div className="w-1 h-8 rounded-full bg-[var(--dk-primary)]" />

                  <div>
                    <h2 className="text-lg md:text-xl font-extrabold text-[var(--dk-text)]">
                      خرید بر اساس دسته‌بندی
                    </h2>

                    <p className="text-xs text-[var(--dk-text-light)] mt-1">
                      محصول مورد نظر خود را سریع‌تر پیدا کنید
                    </p>
                  </div>

                </div>

                <Link
                  href="/category"
                  className="
                    hidden
                    sm:flex
                    items-center
                    gap-2
                    text-sm
                    font-semibold
                    text-[var(--dk-primary)]
                    hover:opacity-70
                    transition
                  "
                >
                  مشاهده همه
                  <FontAwesomeIcon
                    icon={faChevronLeft}
                    className="w-3 h-3"
                  />
                </Link>

              </div>

              {/* Category List */}
              <div
                className="
                  flex
                  gap-3
                  md:gap-4
                  overflow-x-auto
                  scrollbar-hide
                  px-5
                  md:px-7
                  pb-7
                  snap-x
                "
              >
                {categories.map((category, index) => (
                  <Link
                    key={category.id}
                    href={`/category/${category.id}`}
                    className="
                      group
                      shrink-0
                      w-[105px]
                      md:w-[125px]
                      snap-start
                    "
                  >
                    <div
                      className="
                        relative
                        aspect-square
                        rounded-[22px]
                        overflow-hidden
                        bg-[var(--dk-bg)]
                        border
                        border-zinc-200/70
                        dark:border-white/5
                        flex
                        items-center
                        justify-center
                        transition-all
                        duration-300
                        group-hover:-translate-y-1
                        group-hover:shadow-xl
                      "
                    >

                      <div
                        className="
                          absolute
                          w-24
                          h-24
                          rounded-full
                          bg-[var(--dk-primary)]/5
                          transition-transform
                          duration-500
                          group-hover:scale-125
                        "
                      />

                      {category.image ? (
                        <img
                          src={mediaUrl(category.image)}
                          alt={category.name}
                          draggable={false}
                          className="
                            relative
                            z-10
                            w-full
                            h-full
                            object-cover
                            transition-transform
                            duration-500
                            group-hover:scale-110
                          "
                        />
                      ) : (
                        <div
                          className="
                            relative
                            z-10
                            w-20
                            h-20
                            md:w-22
                            md:h-22
                            rounded-full
                            bg-white
                            dark:bg-zinc-900
                            flex
                            items-center
                            justify-center
                            shadow-lg
                            text-[var(--dk-primary)]
                            transition-all
                            duration-300
                            group-hover:scale-110
                          "
                        >
                          <FontAwesomeIcon
                            icon={
                              catIcons[
                                index % catIcons.length
                              ]
                            }
                            className="
                              w-8
                              h-8
                              md:w-10
                              md:h-10
                            "
                          />
                        </div>
                      )}

                      <div
                        className="
                          absolute
                          inset-0
                          bg-gradient-to-tr
                          from-transparent
                          via-white/10
                          to-white/20
                          opacity-0
                          group-hover:opacity-100
                          transition-opacity
                        "
                      />

                    </div>

                    <p
                      className="
                        text-center
                        text-xs
                        md:text-sm
                        font-semibold
                        text-[var(--dk-text)]
                        mt-3
                        truncate
                        group-hover:text-[var(--dk-primary)]
                        transition
                      "
                    >
                      {category.name}
                    </p>
                  </Link>
                ))}
              </div>

              {/* Mobile all categories */}
              <div className="sm:hidden px-5 pb-5">
                <Link
                  href="/category"
                  className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    h-11
                    rounded-xl
                    border
                    border-[var(--dk-primary)]/20
                    text-[var(--dk-primary)]
                    text-sm
                    font-semibold
                  "
                >
                  مشاهده همه دسته‌بندی‌ها
                </Link>
              </div>

            </div>

          </section>
        )}


{/* --------------------------------
    Page Header — Responsive
-------------------------------- */}

<div className="mb-4 flex items-center justify-between gap-3 md:mb-6">

  <div className="min-w-0">
    <h1 className="truncate text-lg font-extrabold text-[var(--dk-text)] md:text-2xl">
      {selectedCategory?.name || "همه محصولات"}
    </h1>

    <p className="mt-1 text-[11px] text-[var(--dk-text-light)] md:text-xs">
      {total.toLocaleString("fa-IR")} محصول
    </p>
  </div>

  {/* Mobile Filter Button */}
  <button
    type="button"
    onClick={() => setShowFilters(true)}
    className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-[var(--dk-text)] transition active:scale-95 md:hidden"
  >
    <FontAwesomeIcon
      icon={faSliders}
      className="h-3.5 w-3.5"
    />
    فیلترها
  </button>

</div>

{/* --------------------------------
    Search & Category
-------------------------------- */}

<div className="mb-5 rounded-2xl border border-zinc-100 bg-white p-3 shadow-sm md:p-4">

  <div className="flex flex-col gap-2.5 md:flex-row md:gap-3">

    {/* Search */}
    <div className="relative min-w-0 flex-1">

      <FontAwesomeIcon
        icon={faSearch}
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
      />

      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            setPage(1);
          }
        }}
        placeholder="جستجوی محصولات..."
        aria-label="جستجوی محصولات"
        className="h-11 w-full rounded-xl border border-zinc-100 bg-zinc-50 pr-10 pl-3 text-sm text-zinc-800 outline-none transition placeholder:text-zinc-400 focus:border-[var(--dk-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--dk-primary)]/10 md:h-12"
      />

    </div>

    {/* Category */}
    <div className="relative md:w-56 md:shrink-0">

      <select
        value={selectedCat}
        onChange={(e) => {
          setSelectedCat(e.target.value);
          setPage(1);
        }}
        aria-label="انتخاب دسته‌بندی"
        className="h-10 w-full appearance-none rounded-xl border border-zinc-100 bg-white px-3 pl-9 text-xs text-zinc-600 outline-none transition focus:border-[var(--dk-primary)] md:h-12 md:text-sm"
      >
        <option value="">همه دسته‌بندی‌ها</option>

        {categories.map((category) => (
          <option
            key={category.id}
            value={category.id}
          >
            {category.name}
          </option>
        ))}
      </select>

      <svg
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="m6 9 6 6 6-6"
        />
      </svg>

    </div>

  </div>

</div>


        {/* --------------------------------
            Active Filters
        -------------------------------- */}

        {hasAnyFilter && (
          <div className="flex flex-wrap items-center gap-2 mb-5">

            <span className="text-xs text-[var(--dk-text-light)]">
              فیلترهای فعال:
            </span>

            {search && (
              <FilterTag
                label={`جستجو: ${search}`}
                onRemove={() => clearFilter("search")}
              />
            )}

            {selectedCategory && (
              <FilterTag
                label={selectedCategory.name}
                onRemove={() => clearFilter("category")}
              />
            )}

            {hasDiscount && (
              <FilterTag
                label="تخفیف‌دار"
                onRemove={() => clearFilter("discount")}
              />
            )}

            {inStock && (
              <FilterTag
                label="موجود"
                onRemove={() => clearFilter("inStock")}
              />
            )}

            {minRating > 0 && (
              <FilterTag
                label={`${minRating} ستاره به بالا`}
                onRemove={() => clearFilter("rating")}
              />
            )}

            {(minPrice || maxPrice) && (
              <FilterTag
                label={`قیمت ${minPrice || "۰"} - ${
                  maxPrice || "∞"
                }`}
                onRemove={() => clearFilter("price")}
              />
            )}

            <button
              type="button"
              onClick={clearAllFilters}
              className="
                text-xs
                text-red-500
                hover:underline
                mr-2
              "
            >
              حذف همه
            </button>

          </div>
        )}

        {/* --------------------------------
            Main Content
        -------------------------------- */}

        <div className="flex gap-6">

          {/* Desktop Filters */}
          <aside className="hidden md:block w-60 shrink-0">

            <div className="dk-card p-5 sticky top-24">

              <div className="flex items-center gap-2 mb-6">

                <FontAwesomeIcon
                  icon={faSliders}
                  className="
                    w-4
                    h-4
                    text-[var(--dk-primary)]
                  "
                />

                <h3 className="font-bold text-[var(--dk-text)]">
                  فیلتر محصولات
                </h3>

              </div>

              <FiltersPanel />

            </div>

          </aside>

          {/* Mobile Filters */}
          {showFilters && (
            <div
              className="
                fixed
                inset-0
                z-50
                bg-black/40
                md:hidden
              "
              onClick={() => setShowFilters(false)}
            >
              <div
                className="
                  absolute
                  right-0
                  top-0
                  bottom-0
                  w-[85%]
                  max-w-sm
                  bg-white
                  p-5
                  overflow-y-auto
                  shadow-2xl
                "
                onClick={(e) => e.stopPropagation()}
              >

                <div className="flex items-center justify-between mb-6">

                  <h3 className="font-bold text-lg">
                    فیلترها
                  </h3>

                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="
                      w-9
                      h-9
                      rounded-full
                      bg-[var(--dk-bg)]
                      flex
                      items-center
                      justify-center
                    "
                  >
                    <FontAwesomeIcon
                      icon={faX}
                      className="w-4 h-4"
                    />
                  </button>

                </div>

                <FiltersPanel />

                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="
                    w-full
                    h-12
                    rounded-xl
                    bg-[var(--dk-primary)]
                    text-white
                    font-bold
                    mt-8
                  "
                >
                  نمایش محصولات
                </button>

              </div>
            </div>
          )}

          {/* --------------------------------
              Products
          -------------------------------- */}

          <main className="flex-1 min-w-0">

            {/* Sort Toolbar */}
            <div className="dk-card mb-5 p-3">

              <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">

                <div
                  className="
                    flex
                    items-center
                    gap-2
                    shrink-0
                    text-sm
                    font-bold
                  "
                >
                  <FontAwesomeIcon
                    icon={faArrowDownWideShort}
                    className="
                      w-4
                      h-4
                      text-[var(--dk-primary)]
                    "
                  />

                  <span>
                    مرتب‌سازی:
                  </span>
                </div>

                <div className="w-px h-6 bg-zinc-200 shrink-0" />

                {sortOptions.map((option) => {
                  const active = sort === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setSort(option.value);
                        setPage(1);
                      }}
                      className={`
                        relative
                        shrink-0
                        px-3
                        py-2
                        rounded-lg
                        text-sm
                        whitespace-nowrap
                        transition-all
                        duration-200

                        ${
                          active
                            ? `
                              bg-[var(--dk-primary)]/10
                              text-[var(--dk-primary)]
                              font-bold
                            `
                            : `
                              text-[var(--dk-text-light)]
                              hover:text-[var(--dk-text)]
                              hover:bg-[var(--dk-bg)]
                            `
                        }
                      `}
                    >
                      {option.label}

                      {active && (
                        <span
                          className="
                            absolute
                            bottom-0
                            left-3
                            right-3
                            h-0.5
                            rounded-full
                            bg-[var(--dk-primary)]
                          "
                        />
                      )}
                    </button>
                  );
                })}

              </div>

            </div>

            {/* Results */}
            {loading ? (

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">

                {Array.from({ length: 12 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="
                        dk-card
                        p-3
                        overflow-hidden
                      "
                    >
                      <div className="aspect-square rounded-xl bg-[var(--dk-bg)] animate-pulse mb-4" />

                      <div className="h-3 bg-[var(--dk-bg)] rounded-full w-4/5 animate-pulse mb-3" />

                      <div className="h-3 bg-[var(--dk-bg)] rounded-full w-1/2 animate-pulse mb-5" />

                      <div className="h-5 bg-[var(--dk-bg)] rounded-full w-2/3 animate-pulse" />
                    </div>
                  ),
                )}

              </div>

            ) : products.length === 0 ? (

              <div className="dk-card py-24 text-center">

                <div
                  className="
                    mx-auto
                    w-20
                    h-20
                    rounded-full
                    bg-[var(--dk-bg)]
                    flex
                    items-center
                    justify-center
                    mb-5
                  "
                >
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="
                      w-8
                      h-8
                      text-[var(--dk-text-light)]
                    "
                  />
                </div>

                <h3 className="font-bold text-lg mb-2">
                  محصولی پیدا نشد
                </h3>

                <p className="text-sm text-[var(--dk-text-light)]">
                  هیچ محصولی با این مشخصات یافت نشد.
                </p>

                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="
                      mt-6
                      px-5
                      py-2.5
                      rounded-xl
                      bg-[var(--dk-primary)]
                      text-white
                      text-sm
                      font-semibold
                    "
                  >
                    پاک کردن فیلترها
                  </button>
                )}

              </div>

            ) : (

              <>

                {/* Result count */}
                <div className="flex items-center justify-between mb-4">

                  <p className="text-xs text-[var(--dk-text-light)]">
                    نمایش {products.length.toLocaleString("fa-IR")} محصول از{" "}
                    {total.toLocaleString("fa-IR")}
                  </p>

                </div>

                {/* Grid */}
                <div
                  className="
                    grid
                    grid-cols-2
                    md:grid-cols-3
                    lg:grid-cols-4
                    gap-3
                    md:gap-4
                  "
                >
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      wishlisted={isWishlisted(product.id)}
                      onToggleWishlist={() =>
                        toggle(product.id)
                      }
                    />
                  ))}
                </div>

              </>
            )}

            {/* --------------------------------
                Pagination
            -------------------------------- */}

            {totalPages > 1 && (
              <div className="flex justify-center mt-10">

                <div
                  className="
                    dk-card
                    p-2
                    flex
                    items-center
                    gap-1
                  "
                >

                  {/* Previous */}
                  <button
                    type="button"
                    onClick={() =>
                      setPage(Math.max(1, page - 1))
                    }
                    disabled={page === 1}
                    className="
                      w-10
                      h-10
                      rounded-lg
                      flex
                      items-center
                      justify-center
                      hover:bg-[var(--dk-bg)]
                      disabled:opacity-30
                      transition
                    "
                  >
                    <FontAwesomeIcon
                      icon={faChevronRight}
                      className="w-3.5 h-3.5"
                    />
                  </button>

                  {/* Pages */}
                  {Array.from(
                    {
                      length: Math.min(totalPages, 7),
                    },
                    (_, index) => {
                      let p: number;

                      if (totalPages <= 7) {
                        p = index + 1;
                      } else if (page <= 4) {
                        p = index + 1;
                      } else if (
                        page >= totalPages - 3
                      ) {
                        p =
                          totalPages - 6 + index;
                      } else {
                        p = page - 3 + index;
                      }

                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPage(p)}
                          className={`
                            w-10
                            h-10
                            rounded-lg
                            text-sm
                            font-semibold
                            transition

                            ${
                              page === p
                                ? "text-white shadow-sm"
                                : "hover:bg-[var(--dk-bg)]"
                            }
                          `}
                          style={
                            page === p
                              ? {
                                  background:
                                    "var(--dk-primary)",
                                }
                              : undefined
                          }
                        >
                          {p}
                        </button>
                      );
                    },
                  )}

                  {/* Next */}
                  <button
                    type="button"
                    onClick={() =>
                      setPage(
                        Math.min(
                          totalPages,
                          page + 1,
                        ),
                      )
                    }
                    disabled={
                      page === totalPages
                    }
                    className="
                      w-10
                      h-10
                      rounded-lg
                      flex
                      items-center
                      justify-center
                      hover:bg-[var(--dk-bg)]
                      disabled:opacity-30
                      transition
                    "
                  >
                    <FontAwesomeIcon
                      icon={faChevronLeft}
                      className="w-3.5 h-3.5"
                    />
                  </button>

                </div>

              </div>
            )}

          </main>

        </div>

      </div>
    </div>
  );
}

/* ==========================================
   Page
========================================== */

export default function ProductsPage() {
  return (
    <>


      <Suspense
        fallback={
          <div className="dk-container py-8">

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">

              {Array.from({ length: 12 }).map(
                (_, index) => (
                  <div
                    key={index}
                    className="dk-card p-3 animate-pulse"
                  >
                    <div className="aspect-square rounded-xl bg-[var(--dk-bg)] mb-4" />

                    <div className="h-3 bg-[var(--dk-bg)] rounded-full w-3/4 mb-3" />

                    <div className="h-3 bg-[var(--dk-bg)] rounded-full w-1/2" />
                  </div>
                ),
              )}

            </div>

          </div>
        }
      >
        <ProductsContent />
      </Suspense>
    </>
  );
}