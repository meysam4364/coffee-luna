
"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

const items = [
  {
    label: "خانه",
    href: "/",
    icon: (active: boolean) => (
      <svg className="w-6 h-6" fill={active ? "var(--dk-primary)" : "none"} stroke={active ? "var(--dk-primary)" : "var(--dk-text-light)"} viewBox="0 0 24 24" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    ),
  },
  {
    label: "دسته‌بندی",
    href: "/category",
    icon: (active: boolean) => (
      <svg className="w-6 h-6" fill={active ? "var(--dk-primary)" : "none"} stroke={active ? "var(--dk-primary)" : "var(--dk-text-light)"} viewBox="0 0 24 24" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
      </svg>
    ),
  },
  {
    label: "سبد خرید",
    href: "/cart",
    icon: (active: boolean) => (
      <svg className="w-6 h-6" fill={active ? "var(--dk-primary)" : "none"} stroke={active ? "var(--dk-primary)" : "var(--dk-text-light)"} viewBox="0 0 24 24" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
      </svg>
    ),
  },
  {
    label: "پروفایل",
    href: "/profile",
    icon: (active: boolean) => (
      <svg className="w-6 h-6" fill={active ? "var(--dk-primary)" : "none"} stroke={active ? "var(--dk-primary)" : "var(--dk-text-light)"} viewBox="0 0 24 24" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0" />
      </svg>
    ),
  },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");

    const check = () => setIsMobile(media.matches);

    check();
    media.addEventListener("change", check);

    return () => media.removeEventListener("change", check);
  }, []);

  // عدم نمایش نوار پایین در تمام صفحات پنل کاربری
  const isPanelPage =
    pathname === "/panel" || pathname.startsWith("/panel/");

  if (!isMobile || isPanelPage) return null;

  return (
    <nav
      aria-label="منوی پایین سایت"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--dk-border)] bg-[var(--dk-card)] shadow-[0_-2px_10px_rgba(0,0,0,0.08)] md:hidden"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <div className="flex h-14 items-center justify-around">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(`${item.href}/`));

          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors"
            >
              {item.icon(active)}

              <span
  className={`text-[10px] ${
    active
      ? "font-semibold text-[var(--dk-primary)]"
      : "text-[var(--dk-text-light)]"
  }`}
>
                {item.label}
              </span>

              {active && (
                <span className="absolute top-0 h-0.5 w-6 rounded-full bg-[var(--dk-primary)]" />
              )}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
