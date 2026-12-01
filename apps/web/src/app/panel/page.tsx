"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import { toJalaliHuman } from "@/lib/date";

interface Order {
  id: number;
  orderNumber: string;
  status: string;
  total: number;
  items: { id: number; quantity: number }[];
  createdAt: string;
}

const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  confirmed: "تایید شده",
  processing: "در حال پردازش",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  paid: "پرداخت شده",
};

const statusColors: Record<string, string> = {
  pending: "rgba(255,159,67,0.12)",
  confirmed: "rgba(0,186,209,0.12)",
  processing: "rgba(115,103,240,0.12)",
  shipped: "rgba(128,131,144,0.12)",
  delivered: "rgba(40,199,111,0.12)",
  cancelled: "rgba(255,76,81,0.12)",
};

const statTextColors: Record<string, string> = {
  pending: "#FF9F43",
  confirmed: "#00BAD1",
  processing: "#7367F0",
  shipped: "#808390",
  delivered: "#28C76F",
  cancelled: "#FF4C51",
};

const statusIcons: Record<string, string> = {
  pending: "tabler:clock",
  confirmed: "tabler:circle-check",
  processing: "tabler:loader",
  shipped: "tabler:truck",
  delivered: "tabler:package",
  cancelled: "tabler:circle-x",
};

const quickLinks = [
  {
    label: "سفارشات من",
    href: "/panel/orders",
    icon: "tabler:shopping-cart",
    desc: "مشاهده و پیگیری سفارشات",
    color: "#7367F0",
  },
  {
    label: "کیف پول",
    href: "/panel/wallet",
    icon: "tabler:wallet",
    desc: "مدیریت کیف پول و تراکنش‌ها",
    color: "#FF9F43",
  },
  {
    label: "علاقه‌مندی‌ها",
    href: "/panel/wishlist",
    icon: "tabler:heart",
    desc: "محصولات مورد علاقه",
    color: "#FF4C51",
  },
  {
    label: "آدرس‌ها",
    href: "/panel/addresses",
    icon: "tabler:map-pin",
    desc: "مدیریت آدرس‌های تحویل",
    color: "#28C76F",
  },
  {
    label: "اطلاعات حساب",
    href: "/panel/profile",
    icon: "tabler:user",
    desc: "ویرایش اطلاعات شخصی",
    color: "#00BAD1",
  },
];

export default function PanelDashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSpent: 0,
    walletBalance: 0,
    wishlistCount: 0,
  });

  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("fa-IR", {
      useGrouping: true,
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  };

  useEffect(() => {
    Promise.all([
      api
        .get<{ data: Order[]; total: number }>("/orders?take=5")
        .catch(() => ({ data: [], total: 0 })),

      api
        .get<{ balance: number }>("/wallet/balance")
        .catch(() => ({ balance: 0 })),

      api.get<any[]>("/wishlist").catch(() => []),
    ])
      .then(([ordersRes, wallet, wishlist]) => {
        const orders = ordersRes.data || [];

        setRecentOrders(orders.slice(0, 5));

        setStats({
          totalOrders: ordersRes.total || orders.length,
          totalSpent: orders.reduce(
            (sum, order) => sum + Number(order.total || 0),
            0,
          ),
          walletBalance: Number(wallet.balance || 0),
          wishlistCount: Array.isArray(wishlist) ? wishlist.length : 0,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        <div>
          <div className="h-7 w-28 rounded-lg animate-pulse bg-gray-200" />
          <div className="h-4 w-48 rounded-lg animate-pulse bg-gray-200 mt-2" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 rounded-2xl animate-pulse bg-gray-200"
            />
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl animate-pulse bg-gray-200"
            />
          ))}
        </div>

        <div className="h-72 rounded-2xl animate-pulse bg-gray-200" />
      </div>
    );
  }

  const statCards = [
    {
      label: "کل سفارشات",
      value: formatPrice(stats.totalOrders),
      icon: "tabler:shopping-cart",
      color: "#7367F0",
      bg: "rgba(115,103,240,0.10)",
    },
    {
      label: "مجموع خرید",
      value: `${formatPrice(stats.totalSpent)} ریال`,
      icon: "tabler:receipt",
      color: "#28C76F",
      bg: "rgba(40,199,111,0.10)",
    },
    {
      label: "موجودی کیف پول",
      value: `${formatPrice(stats.walletBalance)} ریال`,
      icon: "tabler:wallet",
      color: "#FF9F43",
      bg: "rgba(255,159,67,0.10)",
    },
    {
      label: "علاقه‌مندی‌ها",
      value: formatPrice(stats.wishlistCount),
      icon: "tabler:heart",
      color: "#FF4C51",
      bg: "rgba(255,76,81,0.10)",
    },
  ];

  return (
    <div className="animate-fade-in space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background: "rgba(115,103,240,0.10)",
              color: "var(--dk-primary)",
            }}
          >
            <Icon icon="tabler:layout-dashboard" className="w-5 h-5" />
          </div>

          <h1
            className="text-xl sm:text-2xl font-bold"
            style={{ color: "var(--dk-text)" }}
          >
            داشبورد
          </h1>
        </div>

        <p
          className="text-xs sm:text-sm mt-2 mr-11"
          style={{ color: "var(--dk-text-light)" }}
        >
          خلاصه فعالیت‌ها و وضعیت حساب شما
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="group rounded-2xl border bg-white p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            style={{ borderColor: "var(--dk-border)" }}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: card.bg }}
              >
                <Icon
                  icon={card.icon}
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  style={{ color: card.color }}
                />
              </div>

              <Icon
                icon="tabler:arrow-up-right"
                className="w-4 h-4 opacity-0 group-hover:opacity-40 transition"
                style={{ color: card.color }}
              />
            </div>

            <p
              className="text-base sm:text-xl lg:text-2xl font-bold mt-4 truncate"
              style={{ color: "var(--dk-text)" }}
              title={String(card.value)}
            >
              {card.value}
            </p>

            <p
              className="text-[10px] sm:text-xs mt-1.5"
              style={{ color: "var(--dk-text-light)" }}
            >
              {card.label}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold">دسترسی سریع</h2>
            <p
              className="text-[10px] sm:text-xs mt-1"
              style={{ color: "var(--dk-text-light)" }}
            >
              بخش‌های پرکاربرد حساب کاربری
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-2xl border bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: "var(--dk-border)" }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-105"
                style={{
                  background: `${link.color}15`,
                }}
              >
                <Icon
                  icon={link.icon}
                  className="w-5 h-5"
                  style={{ color: link.color }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-xs sm:text-sm">
                  {link.label}
                </p>

                <Icon
                  icon="tabler:chevron-left"
                  className="w-4 h-4 opacity-40 group-hover:opacity-100 transition"
                  style={{ color: link.color }}
                />
              </div>

              <p
                className="text-[10px] sm:text-xs mt-1.5 leading-5 line-clamp-2"
                style={{ color: "var(--dk-text-light)" }}
              >
                {link.desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      <section
        className="rounded-2xl border bg-white overflow-hidden"
        style={{ borderColor: "var(--dk-border)" }}
      >
        {/* Section Header */}
        <div
          className="flex items-center justify-between gap-3 p-4 sm:p-5 border-b"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: "rgba(115,103,240,0.10)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon icon="tabler:shopping-bag" className="w-5 h-5" />
            </div>

            <div>
              <h2 className="font-bold text-sm sm:text-base">
                آخرین سفارشات
              </h2>

              <p
                className="text-[10px] sm:text-xs mt-0.5"
                style={{ color: "var(--dk-text-light)" }}
              >
                آخرین فعالیت‌های خرید شما
              </p>
            </div>
          </div>

          <Link
            href="/panel/orders"
            className="flex items-center gap-1 text-xs sm:text-sm font-medium hover:opacity-70 transition"
            style={{ color: "var(--dk-primary)" }}
          >
            مشاهده همه
            <Icon icon="tabler:chevron-left" className="w-4 h-4" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-4"
              style={{
                background: "rgba(115,103,240,0.08)",
              }}
            >
              <Icon
                icon="tabler:shopping-cart-off"
                className="w-7 h-7"
                style={{ color: "var(--dk-text-light)" }}
              />
            </div>

            <p className="text-sm font-medium">
              هنوز سفارشی ثبت نکرده‌اید.
            </p>

            <p
              className="text-xs mt-1"
              style={{ color: "var(--dk-text-light)" }}
            >
              محصولات مورد علاقه خود را پیدا و خریداری کنید.
            </p>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-xl text-xs sm:text-sm text-white font-medium transition hover:opacity-90"
              style={{ background: "var(--dk-primary)" }}
            >
              <Icon icon="tabler:shopping-bag" className="w-4 h-4" />
              شروع خرید
            </Link>
          </div>
        ) : (
          <div
            className="divide-y"
            style={{ borderColor: "var(--dk-border)" }}
          >
            {recentOrders.map((order) => {
              const normalizedStatus = String(order.status || "").toLowerCase();

              const statusLabel =
                statusLabels[normalizedStatus] || order.status;

              const statusBackground =
                statusColors[normalizedStatus] ||
                "rgba(128,131,144,0.12)";

              const statusText =
                statTextColors[normalizedStatus] || "#808390";

              const statusIcon =
                statusIcons[normalizedStatus] || "tabler:info-circle";

              return (
                <Link
                  key={order.id}
                  href={`/panel/orders/${order.id}`}
                  className="group block p-4 sm:p-5 transition hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    {/* Order Icon */}
                    <div
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: statusBackground,
                        color: statusText,
                      }}
                    >
                      <Icon
                        icon={statusIcon}
                        className="w-5 h-5"
                      />
                    </div>

                    {/* Main */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold truncate">
                          {order.orderNumber}
                        </p>

                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[9px] sm:text-[10px] font-medium"
                          style={{
                            background: statusBackground,
                            color: statusText,
                          }}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1.5 mt-1.5 text-[10px] sm:text-xs"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        <Icon icon="tabler:calendar" className="w-3.5 h-3.5" />
                        <span>{toJalaliHuman(order.createdAt)}</span>

                        <span className="mx-1">•</span>

                        <span>
                          {formatPrice(
                            order.items?.reduce(
                              (sum, item) => sum + item.quantity,
                              0,
                            ) || 0,
                          )}{" "}
                          کالا
                        </span>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-left shrink-0">
                      <p className="text-xs sm:text-sm font-bold whitespace-nowrap">
                        {formatPrice(order.total)}
                      </p>

                      <p
                        className="text-[9px] sm:text-[10px] mt-0.5"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        ریال
                      </p>
                    </div>

                    <Icon
                      icon="tabler:chevron-left"
                      className="w-4 h-4 shrink-0 opacity-30 group-hover:opacity-70 transition"
                      style={{ color: "var(--dk-text-light)" }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}