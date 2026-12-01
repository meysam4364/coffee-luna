"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

const sidebarItems = [
  { label: "داشبورد", href: "/panel", icon: "tabler:layout-dashboard" },
  { label: "سفارشات من", href: "/panel/orders", icon: "tabler:shopping-cart" },
  { label: "کیف پول", href: "/panel/wallet", icon: "tabler:wallet" },
  { label: "علاقه‌مندی‌ها", href: "/panel/wishlist", icon: "tabler:heart" },
  { label: "لیست مقایسه", href: "/panel/compare", icon: "tabler:arrows-exchange" },
  { label: "دیدگاه‌ها", href: "/panel/reviews", icon: "tabler:message-star" },
  { label: "آدرس‌ها", href: "/panel/addresses", icon: "tabler:map-pin" },
  { label: "اطلاعات حساب", href: "/panel/profile", icon: "tabler:user" },
  { label: "امنیت", href: "/panel/security", icon: "tabler:shield-lock" },
  { label: "تیکت‌ها", href: "/panel/tickets", icon: "tabler:headset" },
  {
    label: "پنل فروشندگی",
    href: "/panel/vendor",
    icon: "tabler:briefcase",
    vendorOnly: true,
  },
];

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isVendor, setIsVendor] = useState(false);
  const [walletEnabled, setWalletEnabled] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);

  // تنظیم وضعیت اولیه منو متناسب با اندازه صفحه
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");

    setSidebarOpen(mediaQuery.matches);

    const handleResize = (event: MediaQueryListEvent) => {
      setSidebarOpen(event.matches);
    };

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  // بررسی ورود کاربر
  useEffect(() => {
    let cancelled = false;


    api
      .get<any>("/auth/me")
      .then((response) => {
        if (cancelled) return;

        const u = response?.user ?? response;

        setUser(u);

        setIsVendor(
          u.role === "VENDOR" ||
            u.role === "ADMIN" ||
            u.role === "SUPER_ADMIN",
        );
      })

      .catch(() => {
        if (cancelled) return;



        window.dispatchEvent(new Event("auth:change"));
        router.replace("/auth/login");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  // بررسی فعال بودن کیف پول
useEffect(() => {
  api
    .get<any>("/settings/public")
    .then((settings) => {
      setWalletEnabled(settings.wallet_payment !== "false");
    })
    .catch((err) => {
      console.error("خطا در دریافت تنظیمات کیف پول:", err);
    });
}, []);

  // بستن منو با کلید Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);

    try {
      await api.post("/auth/logout", {});
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      localStorage.removeItem("web_token");
      localStorage.removeItem("web_user");

      window.dispatchEvent(new Event("auth:change"));
      router.replace("/auth/login");
    }
  };

  const visibleItems = sidebarItems.filter(
  (item) =>
    !item.vendorOnly &&
    (item.href !== "/panel/wallet" || walletEnabled),
);

  const activeItem = visibleItems.find(
    (item) =>
      pathname === item.href ||
      (item.href !== "/panel" && pathname.startsWith(`${item.href}/`)),
  );

  // صفحه بارگذاری
  if (loading) {
    return (
      <div
        dir="rtl"
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--dk-bg, #f5f6fa)" }}
      >
        <div
          role="status"
          aria-label="در حال بارگذاری"
          className="w-10 h-10 rounded-full border-4 animate-spin"
          style={{
            borderColor: "var(--dk-primary, #ef4056)",
            borderTopColor: "transparent",
          }}
        />
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f5f6fa] text-gray-800"
    >
      {/* پس‌زمینه تیره هنگام باز بودن منو در موبایل */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="بستن منو"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* سایدبار */}
      <aside
        id="panel-sidebar"
        aria-label="منوی پنل کاربری"
        className={`
          fixed inset-y-0 right-0 z-50
          flex flex-col
          w-[280px] md:w-[250px]
          bg-white
          border-l border-gray-100
          shadow-xl md:shadow-sm
          transition-[transform,width] duration-300 ease-in-out
          ${
  sidebarOpen
    ? "translate-x-0"
    : "translate-x-full md:translate-x-0"
}
          overflow-hidden
        `}
      >
        {/* سربرگ سایدبار */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-100 shrink-0">
          <Link
            href="/panel"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: "var(--dk-primary, #ef4056)" }}
            >
              <Icon
                icon="tabler:shopping-bag"
                className="w-6 h-6 text-white"
              />
            </div>

            <div className="min-w-0">
              <span className="block font-bold text-sm text-gray-800 whitespace-nowrap">
                پنل کاربری
              </span>
              <span className="block text-[11px] text-gray-400 mt-0.5 whitespace-nowrap">
                مدیریت حساب شما
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="بستن منو"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 active:scale-95 transition shrink-0"
          >
            <Icon icon="tabler:x" className="w-5 h-5" />
          </button>
        </div>

        {/* کارت اطلاعات کاربر */}
        <div className="p-4 shrink-0">
          <div className="flex items-center gap-3 rounded-2xl bg-gray-50 border border-gray-100 p-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0"
              style={{
                background: "rgba(239,64,86,0.10)",
                color: "var(--dk-primary, #ef4056)",
              }}
            >
              {(user?.name || "ک").trim().charAt(0) || "ک"}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-gray-800 truncate">
                {user?.name || "کاربر"}
              </p>

              <p
                dir="ltr"
                className="text-xs text-gray-400 mt-1 truncate text-right"
              >
                {user?.email || "خوش آمدید"}
              </p>

              {isVendor && (
                <span className="inline-flex mt-1.5 text-[10px] font-medium text-rose-600 bg-rose-50 rounded-md px-2 py-0.5">
                  حساب فروشندگی
                </span>
              )}
            </div>
          </div>
        </div>

        {/* عنوان منو */}
        <div className="px-5 pb-2 shrink-0">
          <span className="text-[11px] text-gray-400 font-medium">
            منوی اصلی
          </span>
        </div>

        {/* لینک‌ها */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-4">
          <div className="space-y-1">
            {visibleItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/panel" &&
                  pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`
                    group relative flex items-center gap-3
                    min-h-[46px] px-3.5 py-3
                    rounded-xl text-sm
                    transition-all duration-200
                    active:scale-[0.98]
                    ${
                      isActive
                        ? "bg-rose-50 text-rose-600 font-semibold"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                    }
                  `}
                  style={
                    isActive
                      ? { color: "var(--dk-primary, #ef4056)" }
                      : undefined
                  }
                >
                  {isActive && (
                    <span
                      className="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-full"
                      style={{
                        background: "var(--dk-primary, #ef4056)",
                      }}
                    />
                  )}

                  <Icon
                    icon={item.icon}
                    className={`w-[21px] h-[21px] shrink-0 ${
                      isActive
                        ? ""
                        : "text-gray-400 group-hover:text-gray-600"
                    }`}
                  />

                  <span className="flex-1">{item.label}</span>

                  {isActive && (
                    <Icon
                      icon="tabler:chevron-left"
                      className="w-4 h-4 shrink-0"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* خروج از حساب */}
        <div className="p-3 border-t border-gray-100 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            className="flex items-center gap-3 w-full min-h-[46px] px-3.5 py-3 rounded-xl text-sm text-red-500 hover:bg-red-50 active:scale-[0.98] transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Icon
              icon={logoutLoading ? "tabler:loader-2" : "tabler:logout"}
              className={`w-5 h-5 shrink-0 ${
                logoutLoading ? "animate-spin" : ""
              }`}
            />

            <span>
              {logoutLoading ? "در حال خروج..." : "خروج از حساب"}
            </span>
          </button>

          <p className="text-center text-[10px] text-gray-300 mt-2">
            پنل کاربری
          </p>
        </div>
      </aside>

      {/* محتوای اصلی */}

<div
  className="
    min-h-screen flex flex-col min-w-0
    mr-0 md:mr-[250px]
    transition-[margin] duration-300
  "
>
        {/* هدر */}
        <header className="sticky top-0 z-30 h-14 md:h-16 shrink-0 bg-white/95 backdrop-blur-md border-b border-gray-100">
          <div className="h-full flex items-center gap-2 md:gap-3 px-3 sm:px-4 md:px-6">
            {/* دکمه منو */}
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label={sidebarOpen ? "بستن منو" : "باز کردن منو"}
              aria-expanded={sidebarOpen}
              aria-controls="panel-sidebar"
              className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl border border-gray-100 text-gray-600 hover:bg-gray-50 active:scale-95 transition"
            >
              <Icon
                icon={sidebarOpen ? "tabler:menu-2" : "tabler:menu-2"}
                className="w-5 h-5"
              />
            </button>

            {/* مسیر صفحه */}
            <div className="flex items-center gap-2 min-w-0 flex-1 text-sm">
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 shrink-0 text-gray-400 hover:text-rose-500 transition"
              >
                <Icon icon="tabler:home" className="w-4 h-4" />
                <span>فروشگاه</span>
              </Link>

              <Icon
                icon="tabler:chevron-left"
                className="hidden sm:block w-4 h-4 text-gray-300 shrink-0"
              />

              <span className="font-semibold text-gray-800 truncate">
                {activeItem?.label || "پنل کاربری"}
              </span>
            </div>

            {/* لینک فروشگاه */}
            <Link
              href="/"
              aria-label="بازگشت به فروشگاه"
              title="بازگشت به فروشگاه"
              className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-50 hover:text-rose-500 transition"
            >
              <Icon
                icon="tabler:external-link"
                className="w-5 h-5"
              />
            </Link>
          </div>
        </header>

        {/* بدنه صفحه */}


<main
  className="flex-1 min-w-0 w-full p-3 sm:p-4 md:p-6 lg:p-8"
  style={{
    paddingBottom: "calc(110px + env(safe-area-inset-bottom, 0px))",
  }}
>
  <div className="w-full max-w-[1600px] mx-auto min-w-0">
    {children}
  </div>
</main>



        {/* فوتر موبایل */}
        <footer className="md:hidden px-4 py-4 text-center border-t border-gray-100 bg-white/70">
          <p className="text-[11px] text-gray-400">
            پنل کاربری شما
          </p>
        </footer>
      </div>
    </div>
  );
}