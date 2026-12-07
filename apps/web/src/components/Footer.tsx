
"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { api } from "@/lib/api";



import {
  siInstagram,
  siTelegram,
  siWhatsapp,
} from "simple-icons";

import { colorLogos } from "@persianlabs/icons";

function SocialIcon({ id }: { id: string }) {
  const simpleIcons: Record<string, { path: string }> = {
    instagram: siInstagram,
    telegram: siTelegram,
    whatsapp: siWhatsapp,
  };

 const iranianIcons: Record<string, {
  width?: number;
  height?: number;
  body: string;
}> = {
    bale: colorLogos["social-bale"],
    rubika: colorLogos["social-rubika"],
  };

  const iranianIcon = iranianIcons[id];

  if (iranianIcon) {
    return (
      <svg
        viewBox={`0 0 ${iranianIcon.width ?? 40} ${iranianIcon.height ?? 40}`}
        className="h-5 w-5 shrink-0"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: iranianIcon.body }}
      />
    );
  }

  const icon = simpleIcons[id];

  if (!icon) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d={icon.path} />
    </svg>
  );
}



interface FooterLink {
  label: string;
  href: string;
}

interface FooterCategory {
  id: number;
  name: string;
  slug?: string;
  parentId?: number | null;
  children?: FooterCategory[];
}
interface FooterConfig {
  aboutTitle: string;
  aboutLinks: FooterLink[];
  customerTitle: string;
  customerLinks: FooterLink[];
  guideTitle: string;
  guideLinks: FooterLink[];
  socialTitle: string;
  copyright: string;
  shopName: string;
  shopDescription: string;
  shopLogo: string;
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  socialInstagram: string;
  socialTelegram: string;
  socialWhatsapp: string;
  socialBale: string;
  socialRubika: string;
  enamadImage: string;
  enamadLink: string;
}

interface PublicSettings {
  shop_name?: string;
  shop_description?: string;
  shop_logo?: string;
  site_name?: string;
  site_description?: string;
  support_phone?: string;
  support_email?: string;
  contact_address?: string;
  social_instagram?: string;
  social_telegram?: string;
  social_whatsapp?: string;
  social_bale?: string;
  social_rubika?: string;
  footer_config?: string | Record<string, unknown> | null;
}

const defaultFooter: FooterConfig = {
  aboutTitle: process.env.NEXT_PUBLIC_SITE_SHORT_NAME || "فروشگاه",
  aboutLinks: [
    { label: "درباره ما", href: "/about" },
    { label: "تماس با ما", href: "/contact" },
  ],
  customerTitle: "دسترسی سریع",
  customerLinks: [
    // { label: "راهنمای خرید", href: "#" },
    // { label: "شرایط بازگشت کالا", href: "/rules" },
    // { label: "پرسش‌های متداول", href: "#" },
  ],
  guideTitle: "راهنمای خرید",
  guideLinks: [
    // { label: "نحوه ثبت سفارش", href: "#" },
    // { label: "روش‌های پرداخت", href: "#" },
    // { label: "روش‌های ارسال", href: "#" },
  ],
  socialTitle: "اطلاعات تماس",
  copyright:
    "استفاده از مطالب فروشگاه فقط برای مقاصد غیرتجاری و با ذکر منبع بلامانع است.",
  shopName: process.env.NEXT_PUBLIC_SITE_NAME || "فروشگاه",
  shopDescription: process.env.NEXT_PUBLIC_SITE_DESCRIPTION || "",
  shopLogo: "",
  contactAddress: "",
  contactPhone: "",
  contactEmail: "",
  socialInstagram: "",
  socialTelegram: "",
  socialWhatsapp: "",
  socialBale: "",
socialRubika: "",
  enamadImage: "",
  enamadLink: "",
};

function safeParseFooterConfig(
  value: PublicSettings["footer_config"]
): Partial<FooterConfig> {
  if (!value) return {};

  try {
    const parsed =
      typeof value === "string" ? JSON.parse(value) : value;

    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getApiAssetUrl(path: string) {
  if (!path) return "";

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "";

  if (/^https?:\/\//i.test(apiBase)) {
    try {
      const origin = new URL(apiBase).origin;
      return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
    } catch {
      return path;
    }
  }

  return path.startsWith("/") ? path : `/${path}`;
}

function getSocialUrl(value: string) {
  if (!value) return "";

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `https://${value.replace(/^\/+/, "")}`;
}

function buildCategoryTree(items: FooterCategory[]): FooterCategory[] {
  const nodes = new Map<number, FooterCategory>();

  function register(
    category: FooterCategory,
    inheritedParentId: number | null = null
  ) {
    const parentId = category.parentId ?? inheritedParentId;
    let node = nodes.get(category.id);

    if (!node) {
      node = { ...category, parentId, children: [] };
      nodes.set(category.id, node);
    } else {
      Object.assign(node, category);
      node.parentId = parentId;
    }

    for (const child of category.children ?? []) {
      register(child, category.id);
    }
  }

  items.forEach((item) => register(item));

  for (const node of nodes.values()) {
    node.children = [];
  }

  const roots: FooterCategory[] = [];

  for (const node of nodes.values()) {
    const parentId = node.parentId;

    if (parentId != null && nodes.has(parentId)) {
      const parent = nodes.get(parentId)!;

      if (!parent.children!.some((item) => item.id === node.id)) {
        parent.children!.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  const sortTree = (list: FooterCategory[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    list.forEach((item) => sortTree(item.children || []));
  };

  sortTree(roots);
  return roots;
}

function extractCategories(response: any): FooterCategory[] {
  const payload = response?.data ?? response;

  const list: FooterCategory[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.value)
      ? payload.value
      : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.categories)
          ? payload.categories
          : [];

  return buildCategoryTree(list);
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <h3 className="relative mb-2.5 pb-1.5 text-[12px] font-extrabold text-[var(--dk-text)] after:absolute after:bottom-0 after:right-0 after:h-[2px] after:w-6 after:rounded-full after:bg-[var(--dk-primary)]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function FooterLinks({ links }: { links: FooterLink[] }) {
  return (
    <ul className="space-y-1">
      {links.map((link, index) => (
        <li key={`${link.href}-${index}`}>
          <Link
            href={link.href || "#"}
            className="inline-block text-[11px] leading-5 text-gray-500 transition-all hover:translate-x-[-2px] hover:text-[var(--dk-primary)]"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  const [config, setConfig] = useState<FooterConfig>(defaultFooter);
  const [categories, setCategories] = useState<FooterCategory[]>([]);

  useEffect(() => {
    let active = true;

    async function loadFooter() {
      try {
        const apiBase =
          process.env.NEXT_PUBLIC_API_URL || "/api/v1";

        const response = await fetch(
          `${apiBase.replace(/\/+$/, "")}/settings/public`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("دریافت تنظیمات فوتر ناموفق بود");
        }

        const settings: PublicSettings = await response.json();

        if (!active) return;

        const savedConfig = safeParseFooterConfig(
          settings.footer_config
        );

        setConfig({
          ...defaultFooter,
          ...savedConfig,

          // اطلاعات اصلی از API عمومی
          shopName:
            settings.shop_name ||
            settings.site_name ||
            savedConfig.shopName ||
            defaultFooter.shopName,

          shopDescription:
            settings.shop_description ||
            settings.site_description ||
            savedConfig.shopDescription ||
            defaultFooter.shopDescription,

          shopLogo: getApiAssetUrl(
            settings.shop_logo || savedConfig.shopLogo || ""
          ),

          contactPhone:
            settings.support_phone ||
            savedConfig.contactPhone ||
            "",

          contactEmail:
            settings.support_email ||
            savedConfig.contactEmail ||
            "",

          contactAddress:
            settings.contact_address ||
            savedConfig.contactAddress ||
            "",

          socialInstagram:
            settings.social_instagram ||
            savedConfig.socialInstagram ||
            "",

          socialTelegram:
            settings.social_telegram ||
            savedConfig.socialTelegram ||
            "",

          socialWhatsapp:
            settings.social_whatsapp ||
            savedConfig.socialWhatsapp ||
            "",

            socialBale:
  settings.social_bale ||
  savedConfig.socialBale ||
  "",

socialRubika:
  settings.social_rubika ||
  savedConfig.socialRubika ||
  "",
        });
      } catch (error) {
        console.error("Footer settings error:", error);
      }
    }

    async function loadCategories() {
      try {
        const response = await api.get("/categories");
        const list = extractCategories(response);

        if (active) {
          setCategories(
            list.filter((item) => item && item.id && item.name)
          );
        }
      } catch (error) {
        console.error("Footer categories error:", error);
      }
    }

    loadFooter();
    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  const quickLinks = [
    ...(Array.isArray(config.aboutLinks) ? config.aboutLinks : []),
    ...(Array.isArray(config.customerLinks) ? config.customerLinks : []),
    ...(Array.isArray(config.guideLinks) ? config.guideLinks : []),
  ].filter(
    (link, index, list) =>
      link?.label &&
      list.findIndex((item) => item.href === link.href) === index
  );

  const visibleCategories = categories.slice(0, 8);
  const middleIndex = Math.ceil(visibleCategories.length / 2);

  const categoryColumns = [
    visibleCategories.slice(0, middleIndex),
    visibleCategories.slice(middleIndex),
  ];

  const socialLinks = [
  { id: "instagram", label: "Instagram", href: getSocialUrl(config.socialInstagram) },
  { id: "telegram", label: "Telegram", href: getSocialUrl(config.socialTelegram) },
  { id: "whatsapp", label: "WhatsApp", href: getSocialUrl(config.socialWhatsapp) },
  { id: "bale", label: "Bale", href: getSocialUrl(config.socialBale) },
  { id: "rubika", label: "Rubika", href: getSocialUrl(config.socialRubika) },
].filter((item) => item.href);

  return (
    <footer
      dir="rtl"
      className="mt-4 border-t border-[var(--dk-border)] bg-[var(--dk-card)] text-[var(--dk-text)]"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-4 md:gap-x-7">

          {/* دسته‌بندی محصولات */}
          <FooterColumn title="دسته‌بندی محصولات">
            {categories.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3">
                {categoryColumns.map((column, columnIndex) => (
                  <ul key={columnIndex} className="space-y-1">
                    {column.map((category) => (
                      <li key={category.id}>
                        <Link
                          href={`/category/${category.id}`}
                          className="text-[11px] leading-5 text-gray-600 transition-colors hover:text-[var(--dk-primary)]"
                        >
                          {category.name}
                        </Link>

                        {category.children &&
                          category.children.length > 0 && (
                            <ul className="mr-1.5 mt-0.5 space-y-0.5 border-r border-gray-100 pr-1.5">
                              {category.children.slice(0, 3).map((child) => (
                                <li key={child.id}>
                                  <Link
                                    href={`/category/${child.id}`}
                                    className="text-[10px] leading-4 text-gray-400 transition-colors hover:text-[var(--dk-primary)]"
                                  >
                                    {child.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-gray-400">
                دسته‌بندی‌ای برای نمایش وجود ندارد.
              </p>
            )}

            <Link
              href="/category"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-[var(--dk-primary)] hover:opacity-75"
            >
              مشاهده همه دسته‌بندی‌ها
              <span>←</span>
            </Link>
          </FooterColumn>

          {/* دسترسی سریع */}
          <FooterColumn title={config.customerTitle || "دسترسی سریع"}>
            <FooterLinks links={quickLinks} />
          </FooterColumn>

          {/* درباره فروشگاه */}
          <FooterColumn title={config.aboutTitle || "درباره فروشگاه"}>
            <div className="space-y-1.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-[13px] font-black text-[var(--dk-text)] transition-colors hover:text-[var(--dk-primary)]"
              >
                {config.shopLogo && (
                  <img
                    src={config.shopLogo}
                    alt={config.shopName}
                    className="h-8 w-8 rounded-md object-contain"
                  />
                )}

                <span>{config.shopName}</span>
              </Link>

              <p className="text-[11px] leading-5 text-gray-500 text-justify">
                {config.shopDescription ||
                  "ما در تلاش هستیم تجربه‌ای آسان و مطمئن از خرید آنلاین برای شما فراهم کنیم."}
              </p>
            </div>
          </FooterColumn>

          {/* تماس و شبکه‌های اجتماعی */}
          <FooterColumn title={config.socialTitle || "اطلاعات تماس"}>
            <div className="space-y-1.5">
              {config.contactAddress && (
                <div className="flex items-start gap-1.5">
                  <span className="mt-0.5 text-xs text-[var(--dk-primary)]">⌖</span>
                  <p className="text-[11px] leading-5 text-gray-500">
                    {config.contactAddress}
                  </p>
                </div>
              )}

              {config.contactPhone && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[var(--dk-primary)]">☎</span>
                  <a
                    href={`tel:${config.contactPhone}`}
                    dir="ltr"
                    className="text-[11px] text-gray-500 transition-colors hover:text-[var(--dk-primary)]"
                  >
                    {config.contactPhone}
                  </a>
                </div>
              )}

              {config.contactEmail && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[var(--dk-primary)]">✉</span>
                  <a
                    href={`mailto:${config.contactEmail}`}
                    dir="ltr"
                    className="break-all text-[11px] text-gray-500 transition-colors hover:text-[var(--dk-primary)]"
                  >
                    {config.contactEmail}
                  </a>
                </div>
              )}

              {socialLinks.length > 0 && (
  <div className="flex flex-wrap items-center gap-2 pt-2">
    {socialLinks.map((social) => (
      <a
        key={social.id}
        href={social.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={social.label}
        title={social.label}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-[var(--dk-primary)] transition-colors hover:bg-[var(--dk-primary)] hover:text-white"
      >
        <SocialIcon id={social.id} />
      </a>
    ))}
  </div>
)}


<div className="flex flex-wrap items-center gap-3 pt-2">
  {/* نماد اینماد */}
  {config.enamadImage ? (
    <a
      href={config.enamadLink || "#"}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-16 w-16 items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 transition hover:border-[var(--dk-primary)] hover:shadow-sm"
    >
      <img
        src={config.enamadImage}
        alt="نماد اعتماد الکترونیکی"
        className="h-full w-full object-contain"
      />
    </a>
  ) : (
    <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-center text-[9px] leading-3 text-gray-400">
      نماد اعتماد
    </div>
  )}

  {/* نشان اعتماد زیبال */}
  <a
    href="https://gateway.zibal.ir/trustMe/iranlunacoffee.com"
    target="_blank"
    rel="noopener noreferrer"
    title="استعلام نشان اعتماد زیبال"
    aria-label="استعلام نشان اعتماد زیبال"
    className="inline-flex h-16 w-16 items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 transition hover:border-[var(--dk-primary)] hover:shadow-sm"
  >
    <img
      src="https://zibal.ir/trust/assets/1.png"
      alt="نشان اعتماد زیبال"
      className="h-full w-full object-contain"
      loading="lazy"
    />
  </a>
</div>


            </div>
          </FooterColumn>
        </div>

        {/* کپی‌رایت */}
        <div className="mt-3 border-t border-gray-100 pt-2">
          <p className="text-center text-[9px] leading-5 text-gray-400">
            {config.copyright}
          </p>

          <p className="mt-0.5 text-center text-[9px] text-gray-500">
            کلیه حقوق این سایت متعلق به{" "}
            <span className="font-bold text-gray-700">
              {config.shopName}
            </span>{" "}
            می‌باشد.
          </p>



        </div>
      </div>
    </footer>
  );
}
