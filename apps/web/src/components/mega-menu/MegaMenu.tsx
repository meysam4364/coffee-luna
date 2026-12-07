"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CategoryTree {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  _count: { products: number };
  children: CategoryTree[];
}

interface Brand {
  id: number;
  name: string;
  slug: string;
  logo: string | null;
}

interface SidebarLink {
  label: string;
  icon: string;
  href: string;
}

interface CategoryConfig {
  categoryId: number;
  icon: string | null;
  iconType: string;
  sidebarBanner: string | null;
  sidebarBannerLink: string | null;
  sidebarLinks: string;
}

interface MegaMenuConfig {
  id: number;
  menuId: number | null;
  showCategories: boolean;
  showBrands: boolean;
  tabs: string;
  sidebarTitle: string | null;
  sidebarLinks: string;
  sidebarBanner: string | null;
  sidebarBannerLink: string | null;
  sidebarBannerSize: string | null;
  menu?: { items: any[] } | null;
}

export default function MegaMenu({ isOpen, onClose }: MegaMenuProps) {
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [tabs, setTabs] = useState<string[]>([
    "دسته‌بندی‌ها",
    "برندها",
  ]);
  const [categories, setCategories] = useState<CategoryTree[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryTree | null>(null);
  const [config, setConfig] = useState<MegaMenuConfig | null>(null);
  const [catConfigs, setCatConfigs] = useState<
    Map<number, CategoryConfig>
  >(new Map());
  const [loading, setLoading] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Load menu data when opened.
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    setLoading(true);
    setActiveTab(null);
    setSelectedCategory(null);

    const loadMenu = async () => {
      const [categoryResult, brandResult, configResult, categoryConfigResult] =
        await Promise.allSettled([
          api.get<CategoryTree[]>("/categories?tree=true"),
          api.get<Brand[]>("/brands"),
          api.get<MegaMenuConfig>("/mega-menu"),
          api.get<CategoryConfig[]>("/mega-menu/categories"),
        ]);

      if (cancelled) return;

      const categoryList =
        categoryResult.status === "fulfilled" &&
        Array.isArray(categoryResult.value)
          ? categoryResult.value
          : [];

      const brandList =
        brandResult.status === "fulfilled" &&
        Array.isArray(brandResult.value)
          ? brandResult.value
          : [];

      const menuConfig =
        configResult.status === "fulfilled"
          ? configResult.value
          : null;

      const categoryConfigs =
        categoryConfigResult.status === "fulfilled" &&
        Array.isArray(categoryConfigResult.value)
          ? categoryConfigResult.value
          : [];

      setCategories(categoryList);
      setBrands(brandList);
      setConfig(menuConfig);

      const categoryMap = new Map<number, CategoryConfig>();

      categoryConfigs.forEach((item) => {
        categoryMap.set(item.categoryId, item);
      });

      setCatConfigs(categoryMap);

      let parsedTabs = ["دسته‌بندی‌ها", "برندها"];

      if (menuConfig?.tabs) {
        try {
          const value = JSON.parse(menuConfig.tabs);

          if (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every((item) => typeof item === "string")
          ) {
            parsedTabs = value;
          }
        } catch {
          // Keep default tabs when stored configuration is invalid.
        }
      }

      setTabs(parsedTabs);
      setActiveTab(parsedTabs[0] ?? null);
      setSelectedCategory(categoryList[0] ?? null);
      setLoading(false);
    };

    void loadMenu();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Keep the selected category valid when the list changes.
  useEffect(() => {
    if (categories.length === 0) {
      setSelectedCategory(null);
      return;
    }

    setSelectedCategory((current) => {
      if (!current) return categories[0];

      return (
        categories.find((category) => category.id === current.id) ??
        categories[0]
      );
    });
  }, [categories]);

  // Close on Escape.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  const isCategoriesTab = activeTab === tabs[0];
  const isBrandsTab = activeTab === tabs[1];

  const getCategoryIcon = (categoryId: number): string => {
    return catConfigs.get(categoryId)?.icon || "tabler:box";
  };

  const parseSidebarLinks = (value?: string | null): SidebarLink[] => {
    if (!value) return [];

    try {
      const parsed: unknown = JSON.parse(value);

      if (!Array.isArray(parsed)) return [];

      return parsed.filter(
        (item): item is SidebarLink =>
          !!item &&
          typeof item.label === "string" &&
          (typeof item.href === "string" || item.href == null),
      );
    } catch {
      return [];
    }
  };

  const getCategorySidebarLinks = (
    categoryId: number,
  ): SidebarLink[] => {
    return parseSidebarLinks(
      catConfigs.get(categoryId)?.sidebarLinks,
    );
  };

  const getCategorySidebarBanner = (
    categoryId: number,
  ): { image: string; link: string | null } | null => {
    const categoryConfig = catConfigs.get(categoryId);

    if (!categoryConfig?.sidebarBanner) return null;

    return {
      image: categoryConfig.sidebarBanner,
      link: categoryConfig.sidebarBannerLink,
    };
  };

  const globalSidebarLinks = parseSidebarLinks(config?.sidebarLinks);

  const categorySidebarLinks = selectedCategory
    ? getCategorySidebarLinks(selectedCategory.id)
    : [];

  const currentSidebarLinks =
    categorySidebarLinks.length > 0
      ? categorySidebarLinks
      : globalSidebarLinks;

  const currentSidebarBanner = selectedCategory
    ? getCategorySidebarBanner(selectedCategory.id) ??
      (config?.sidebarBanner
        ? {
            image: config.sidebarBanner,
            link: config.sidebarBannerLink,
          }
        : null)
    : config?.sidebarBanner
      ? {
          image: config.sidebarBanner,
          link: config.sidebarBannerLink,
        }
      : null;

  const showSidebar =
    Boolean(currentSidebarBanner) ||
    Boolean(config?.sidebarTitle) ||
    currentSidebarLinks.length > 0;

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="بستن منوی فروشگاه"
        onClick={handleClose}
        className="
          fixed inset-0 z-40
          cursor-default bg-slate-950/35
          backdrop-blur-[2px]
          animate-fade-in
        "
      />

      {/* Main menu */}
      <div
  ref={menuRef}
  dir="rtl"
  role="dialog"
  aria-label="منوی فروشگاه"
  className="
    absolute inset-x-0 top-full z-50
    max-h-[calc(100dvh-110px)]
    overflow-y-auto
    rounded-b-2xl
    border border-slate-200/80
    bg-white text-slate-800
    shadow-[0_24px_70px_-20px_rgba(15,23,42,0.25)]
    animate-slide-down
  "
>
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--dk-primary)_10%,white)] text-[var(--dk-primary)]">
                <Icon
                  icon="solar:widget-5-bold-duotone"
                  className="h-6 w-6"
                />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  فروشگاه
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  محصولات و برندهای مورد علاقه‌ات را پیدا کن
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن"
              className="
                flex h-9 w-9 shrink-0 items-center justify-center
                rounded-xl text-slate-500
                transition hover:bg-slate-100 hover:text-slate-900
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-focus-visible:ring-[var(--dk-primary)]
              "
            >
              <Icon
                icon="solar:close-circle-linear"
                className="h-6 w-6"
              />
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-slate-100 px-3 sm:px-6 lg:px-8">
            <div className="flex gap-2 overflow-x-auto">
              {tabs.map((tab, index) => {
                const active = activeTab === tab;

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    aria-pressed={active}
                    className={`
                      relative flex shrink-0 items-center gap-2
                      px-3 py-3 text-xs font-semibold lg:px-4 lg:py-4 lg:text-sm
                      transition-colors duration-200
                      focus-visible:outline-none focus-visible:ring-2
                      focus-visible:ring-inset focus-visible:ring-focus-visible:ring-[var(--dk-primary)]
                      ${
                        active
                          ? "text-[var(--dk-primary)]"
                          : "text-slate-500 hover:text-slate-900"
                      }
                    `}
                  >
                    <Icon
                      icon={
                        index === 0
                          ? "solar:widget-5-linear"
                          : "solar:tag-linear"
                      }
                      className="h-5 w-5"
                    />

                    {tab}

                    {active && (
                      <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-[var(--dk-primary)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-[color-mix(in_srgb,var(--dk-primary)_20%,white)] border-t-[var(--dk-primary)]" />
                <p className="text-sm text-slate-500">
                  در حال بارگذاری فروشگاه...
                </p>
              </div>
            </div>
          ) : (
            <div className="grid min-h-[250px] grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]">
              {/* Right navigation */}
              <aside className="border-b border-slate-100 bg-slate-50/70 p-3 md:border-b-0 md:border-l">
                {isCategoriesTab ? (
                  <div className="flex gap-2 overflow-x-auto pb-1 md:max-h-[320px] lg:max-h-[380px] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
                    {categories.map((category) => {
                      const active =
                        selectedCategory?.id === category.id;

                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() =>
                            setSelectedCategory(category)
                          }
                          onMouseEnter={() =>
                            setSelectedCategory(category)
                          }
                          aria-pressed={active}
                          className={`
                            group relative flex shrink-0 items-center gap-3
                            rounded-xl px-3 py-3 text-right text-sm
                            transition-all duration-200
                            focus-visible:outline-none focus-visible:ring-2
                            focus-visible:ring-focus-visible:ring-[var(--dk-primary)]
                            md:w-full
                            ${
                              active
                                ? "bg-[color-mix(in_srgb,var(--dk-primary)_10%,white)] font-bold text-[var(--dk-primary)] shadow-sm"
                                : "text-slate-600 hover:bg-white hover:text-slate-900"
                            }
                          `}
                        >
                          {active && (
                            <span className="absolute bottom-2 right-0 top-2 w-[3px] rounded-l-full bg-[var(--dk-primary)]" />
                          )}

                          <span
                            className={`
                              flex h-9 w-9 shrink-0 items-center
                              justify-center rounded-lg
                              transition-colors
                              ${
                                active
                                  ? "bg-white text-[var(--dk-primary)]"
                                  : "bg-white text-slate-500 group-hover:text-[var(--dk-primary)]"
                              }
                            `}
                          >
                            <Icon
                              icon={getCategoryIcon(category.id)}
                              className="h-5 w-5"
                            />
                          </span>

                          <span className="max-w-[180px] truncate">
                            {category.name}
                          </span>

                          <Icon
                            icon="tabler:chevron-left"
                            className="mr-auto hidden h-4 w-4 shrink-0 md:block"
                          />
                        </button>
                      );
                    })}

                    {categories.length === 0 && (
                      <p className="p-4 text-sm text-slate-500">
                        دسته‌بندی‌ای برای نمایش وجود ندارد.
                      </p>
                    )}
                  </div>
                ) : isBrandsTab ? (
                  <div className="flex gap-2 overflow-x-auto pb-1 md:max-h-[320px] lg:max-h-[380px] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
                    {brands.map((brand) => (
                      <Link
                        key={brand.id}
                        href={`/brands/${brand.slug}`}
                        onClick={handleClose}
                        className="
                          group flex shrink-0 items-center gap-3
                          rounded-xl px-3 py-2.5 text-sm
                          text-slate-600 transition
                          hover:bg-white hover:text-[var(--dk-primary)]
                          hover:shadow-sm md:w-full
                        "
                      >
                        {brand.logo ? (
                          <img
                            src={mediaUrl(brand.logo)}
                            alt={brand.name}
                            loading="lazy"
                            className="
                              h-9 w-9 shrink-0 rounded-lg
                              border border-slate-100 bg-white
                              object-contain p-1
                            "
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--dk-primary)_10%,white)] font-bold text-[var(--dk-primary)]">
                            {brand.name?.[0] ?? "؟"}
                          </span>
                        )}

                        <span className="max-w-[180px] truncate font-medium">
                          {brand.name}
                        </span>

                        <Icon
                          icon="tabler:chevron-left"
                          className="mr-auto hidden h-4 w-4 md:block"
                        />
                      </Link>
                    ))}

                    {brands.length === 0 && (
                      <p className="p-4 text-sm text-slate-500">
                        برندی برای نمایش وجود ندارد.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="p-4 text-sm leading-6 text-slate-500">
                    این بخش هنوز پیکربندی نشده است.
                  </p>
                )}
              </aside>

              {/* Main panel */}
              <main className="min-w-0 p-3 sm:p-4 lg:p-6">
                {isCategoriesTab ? (
                  selectedCategory ? (
                    <div className="flex flex-col gap-6 lg:flex-row">
                      {/* Category tree */}
                      <section className="min-w-0 flex-1">
                        <div className="mb-5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="mb-1 text-xs font-medium text-[var(--dk-primary)]0">
                              دسته‌بندی محصولات
                            </p>

                            <h3 className="truncate text-lg font-extrabold text-slate-900">
                              {selectedCategory.name}
                            </h3>
                          </div>

                          <Link
                            href={`/category/${selectedCategory.id}`}
                            onClick={handleClose}
                            className="
                              flex shrink-0 items-center gap-1
                              rounded-lg px-3 py-2 text-xs font-bold
                              text-[var(--dk-primary)] transition
hover:bg-[color-mix(in_srgb,var(--dk-primary)_6%,white)]
                              sm:text-sm
                            "
                          >
                            مشاهده همه
                            <Icon
                              icon="tabler:arrow-left"
                              className="h-4 w-4"
                            />
                          </Link>
                        </div>

                        {selectedCategory.children?.length > 0 ? (
                          <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
                            {selectedCategory.children.map((child) => (
                              <div
                                key={child.id}
                                className="min-w-0"
                              >
                                <Link
                                  href={`/category/${child.id}`}
                                  onClick={handleClose}
                                  className="
                                    group mb-2 flex items-start gap-2
                                    text-sm font-bold text-slate-800
                                    transition hover:text-[var(--dk-primary)]
                                  "
                                >
                                  <span className="mt-0.5 h-4 w-1 shrink-0 rounded-full bg-bg-[color-mix(in_srgb,var(--dk-primary)_45%,white)] transition group-hover:bg-[var(--dk-primary)]" />
                                  <span>{child.name}</span>
                                </Link>

                                {child.children?.length > 0 && (
                                  <div className="mr-3 flex flex-col items-start gap-1.5 border-r border-slate-100 pr-3">
                                    {child.children
                                      .slice(0, 5)
                                      .map((grandchild) => (
                                        <Link
                                          key={grandchild.id}
                                          href={`/category/${grandchild.id}`}
                                          onClick={handleClose}
                                          className="
                                            text-xs leading-6 text-slate-500
                                            transition hover:text-[var(--dk-primary)]
                                          "
                                        >
                                          {grandchild.name}
                                        </Link>
                                      ))}

                                    {child.children.length > 5 && (
                                      <Link
                                        href={`/category/${child.id}`}
                                        onClick={handleClose}
                                        className="mt-1 text-xs font-semibold text-[var(--dk-primary)] hover:text-[var(--dk-primary)]"
                                      >
                                        مشاهده همه موارد
                                      </Link>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                            <Icon
                              icon="tabler:folder-open"
                              className="mb-3 h-8 w-8 text-slate-400"
                            />
                            <p className="text-sm font-medium text-slate-600">
                              زیر‌دسته‌ای برای این گروه ثبت نشده است.
                            </p>

                            <Link
                              href={`/category/${selectedCategory.id}`}
                              onClick={handleClose}
                              className="mt-3 text-sm font-bold text-[var(--dk-primary)] hover:text-[var(--dk-primary)]"
                            >
                              مشاهده محصولات
                            </Link>
                          </div>
                        )}
                      </section>

                      {/* Banner and custom links */}
                      {showSidebar && (
                        <aside className="w-full shrink-0 space-y-4 lg:w-48 xl:w-56">
                          {currentSidebarBanner?.image ? (
                            <Link
                              href={currentSidebarBanner.link || "#"}
                              onClick={handleClose}
                              className="
                                group block overflow-hidden rounded-2xl
                                border border-slate-100 bg-slate-50
                              "
                            >
                              <img
                                src={mediaUrl(
                                  currentSidebarBanner.image,
                                )}
                                alt="بنر پیشنهادی"
                                loading="lazy"
                                className="
                                  h-auto max-h-64 w-full object-cover
                                  transition duration-500
                                  group-hover:scale-[1.03]
                                "
                              />
                            </Link>
                          ) : config?.sidebarTitle ? (
                            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--dk-primary)] to-[var(--dk-primary)] p-5 text-white">
                              <div className="absolute -left-6 -top-6 h-24 w-24 rounded-full bg-white/10" />

                              <div className="relative">
                                <Icon
                                  icon="tabler:flame"
                                  className="mb-3 h-6 w-6"
                                />
                                <p className="text-sm font-extrabold leading-6">
                                  {config.sidebarTitle}
                                </p>
                              </div>
                            </div>
                          ) : null}

                          {currentSidebarLinks.length > 0 && (
                            <div className="rounded-2xl border border-slate-100 p-3">
                              <p className="mb-2 px-2 text-xs font-bold text-slate-400">
                                لینک‌های پیشنهادی
                              </p>

                              <div className="space-y-1">
                                {currentSidebarLinks.map((item, index) => (
                                  <Link
                                    key={`${item.label}-${index}`}
                                    href={item.href || "/"}
                                    onClick={handleClose}
                                    className="
                                      group flex items-center gap-2
                                      rounded-lg px-2 py-2.5 text-xs
                                      text-slate-600 transition
                                      hover:bg-[color-mix(in_srgb,var(--dk-primary)_6%,white)] hover:text-[var(--dk-primary)]
                                    "
                                  >
                                    <Icon
                                      icon={
                                        item.icon || "tabler:link"
                                      }
                                      className="h-4 w-4 shrink-0"
                                    />

                                    <span className="min-w-0 flex-1">
                                      {item.label}
                                    </span>

                                    <Icon
                                      icon="tabler:chevron-left"
                                      className="
                                        h-3.5 w-3.5 shrink-0 opacity-0
                                        transition group-hover:opacity-100
                                      "
                                    />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </aside>
                      )}
                    </div>
                  ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center text-center">
                      <Icon
                        icon="tabler:category"
                        className="mb-3 h-10 w-10 text-slate-300"
                      />
                      <p className="text-sm text-slate-500">
                        دسته‌ای برای نمایش وجود ندارد.
                      </p>
                    </div>
                  )
                ) : isBrandsTab ? (
                  <div>
                    <div className="mb-6">
                      <p className="mb-1 text-xs font-medium text-[var(--dk-primary)]0">
                        برندهای فروشگاه
                      </p>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        انتخاب برند
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        برند مورد نظرت را انتخاب کن و محصولاتش را ببین.
                      </p>
                    </div>

                    {brands.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {brands.map((brand) => (
                          <Link
                            key={brand.id}
                            href={`/brands/${brand.slug}`}
                            onClick={handleClose}
                            className="
                              group flex min-w-0 items-center gap-3
                              rounded-xl border border-slate-100
                              bg-white p-3 transition duration-200
                              hover:border-[color-mix(in_srgb,var(--dk-primary)_25%,white)] hover:bg-[color-mix(in_srgb,var(--dk-primary)_6%,white)]
                              hover:shadow-sm
                            "
                          >
                            {brand.logo ? (
                              <img
                                src={mediaUrl(brand.logo)}
                                alt={brand.name}
                                loading="lazy"
                                className="h-10 w-10 shrink-0 rounded-lg object-contain"
                              />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--dk-primary)_10%,white)] font-bold text-[var(--dk-primary)]">
                                {brand.name?.[0] ?? "؟"}
                              </span>
                            )}

                            <span className="min-w-0 truncate text-sm font-semibold text-slate-700 transition group-hover:text-[var(--dk-primary)]">
                              {brand.name}
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                        برندی برای نمایش وجود ندارد.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex min-h-64 flex-col items-center justify-center text-center">
                    <Icon
                      icon="tabler:layout-grid"
                      className="mb-3 h-10 w-10 text-slate-300"
                    />
                    <p className="text-sm text-slate-500">
                      محتوایی برای این بخش تعریف نشده است.
                    </p>
                  </div>
                )}
              </main>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6 lg:px-8">
            <p className="text-[11px] text-slate-400 sm:text-xs">
              محصولات مورد علاقه‌ات را راحت‌تر پیدا کن
            </p>

            <button
              type="button"
              onClick={handleClose}
              className="
                rounded-lg px-3 py-2 text-xs font-semibold
                text-slate-600 transition hover:bg-white
                hover:text-slate-900
                focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-focus-visible:ring-[var(--dk-primary)]
              "
            >
              بستن منو
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
