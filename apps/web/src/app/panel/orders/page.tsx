
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const statusConfig: Record<
  string,
  { label: string; color: string; bg: string; icon: string }
> = {
  pending: {
    label: "در انتظار پرداخت",
    color: "#D97706",
    bg: "#FFF7ED",
    icon: "tabler:clock",
  },
  paid: {
    label: "پرداخت شده",
    color: "#059669",
    bg: "#ECFDF5",
    icon: "tabler:credit-card-check",
  },
  confirmed: {
    label: "تأیید شده",
    color: "#0891B2",
    bg: "#ECFEFF",
    icon: "tabler:circle-check",
  },
  processing: {
    label: "در حال آماده‌سازی",
    color: "#7C3AED",
    bg: "#F5F3FF",
    icon: "tabler:package",
  },
  shipped: {
    label: "ارسال شده",
    color: "#475569",
    bg: "#F1F5F9",
    icon: "tabler:truck",
  },
  delivered: {
    label: "تحویل شده",
    color: "#16A34A",
    bg: "#F0FDF4",
    icon: "tabler:package-check",
  },
  cancelled: {
    label: "لغو شده",
    color: "#DC2626",
    bg: "#FEF2F2",
    icon: "tabler:circle-x",
  },
};

const formatPrice = (value: number) =>
  new Intl.NumberFormat("fa-IR", {
    useGrouping: true,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function PanelOrders() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {


    api
      .get<{ data: Order[]; total: number }>("/orders")
      .then((data) => setOrders(data.data || []))
      .catch(() => router.push("/auth/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-32 rounded-2xl animate-pulse"
            style={{ background: "#F1F5F9" }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto max-w-4xl pb-8">
      {/* Header */}
      <div className="mb-7">
        <div className="flex items-center gap-3 mb-2">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{
              background: "rgba(115,103,240,0.10)",
              color: "var(--dk-primary)",
            }}
          >
            <Icon icon="tabler:shopping-bag" className="h-6 w-6" />
          </div>

          <div>
            <h1
              className="text-xl font-extrabold"
              style={{ color: "var(--dk-text)" }}
            >
              سفارشات من
            </h1>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--dk-text-light)" }}
            >
              مشاهده و پیگیری سفارش‌های شما
            </p>
          </div>
        </div>

        {orders.length > 0 && (
          <div
            className="mt-5 flex items-center justify-between rounded-2xl border px-4 py-3"
            style={{
              borderColor: "var(--dk-border)",
              background: "#FFFFFF",
            }}
          >
            <div className="flex items-center gap-2">
              <Icon
                icon="tabler:clipboard-list"
                className="h-5 w-5"
                style={{ color: "var(--dk-primary)" }}
              />
              <span
                className="text-sm font-medium"
                style={{ color: "var(--dk-text-light)" }}
              >
                تعداد سفارش‌های شما
              </span>
            </div>

            <span
              className="text-lg font-extrabold"
              style={{ color: "var(--dk-primary)" }}
            >
              {orders.length.toLocaleString("fa-IR")}
            </span>
          </div>
        )}
      </div>

      {/* Empty State */}
      {orders.length === 0 ? (
        <div
          className="rounded-3xl border bg-white px-5 py-16 text-center"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div
            className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl"
            style={{ background: "rgba(115,103,240,0.08)" }}
          >
            <Icon
              icon="tabler:shopping-cart-off"
              className="h-10 w-10"
              style={{ color: "var(--dk-primary)" }}
            />
          </div>

          <h2
            className="mb-2 text-base font-bold"
            style={{ color: "var(--dk-text)" }}
          >
            هنوز سفارشی ثبت نکرده‌اید
          </h2>

          <p
            className="mx-auto mb-6 max-w-xs text-sm leading-7"
            style={{ color: "var(--dk-text-light)" }}
          >
            محصولات فروشگاه را مشاهده کنید و اولین سفارش خود را ثبت کنید.
          </p>

          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
            style={{ background: "var(--dk-primary)" }}
          >
            <Icon icon="tabler:shopping-bag" className="h-5 w-5" />
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        /* Orders List */
        <div className="space-y-4">
          {orders.map((order) => {
            const status = String(order.status || "").toLowerCase();

            const config = statusConfig[status] || {
              label: order.status || "نامشخص",
              color: "#64748B",
              bg: "#F1F5F9",
              icon: "tabler:info-circle",
            };

            const itemCount = (order.items || []).reduce(
              (sum, item) => sum + Number(item.quantity || 0),
              0
            );

            return (
              <Link
                key={order.id}
                href={`/panel/orders/${order.id}`}
                className="group block overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                style={{ borderColor: "var(--dk-border)" }}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5"
                  style={{ borderColor: "var(--dk-border)" }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{ background: config.bg, color: config.color }}
                    >
                      <Icon icon={config.icon} className="h-6 w-6" />
                    </div>

                    <div className="min-w-0">
                      <p
                        className="text-xs"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        شماره سفارش
                      </p>
                      <p
                        className="mt-1 truncate text-sm font-extrabold"
                        style={{ color: "var(--dk-text)" }}
                      >
                        {order.orderNumber}
                      </p>
                    </div>
                  </div>

                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
                    style={{ background: config.bg, color: config.color }}
                  >
                    <Icon icon={config.icon} className="h-4 w-4" />
                    {config.label}
                  </span>
                </div>

                {/* Card Details */}
                <div className="px-4 py-4 sm:px-5">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div>
                      <div
                        className="mb-2 flex items-center gap-1.5 text-xs"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        <Icon icon="tabler:calendar" className="h-4 w-4" />
                        تاریخ سفارش
                      </div>
                      <p
                        className="text-xs font-bold sm:text-sm"
                        style={{ color: "var(--dk-text)" }}
                      >
                        {toJalaliHuman(order.createdAt)}
                      </p>
                    </div>

                    <div>
                      <div
                        className="mb-2 flex items-center gap-1.5 text-xs"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        <Icon icon="tabler:package" className="h-4 w-4" />
                        تعداد کالا
                      </div>
                      <p
                        className="text-sm font-bold"
                        style={{ color: "var(--dk-text)" }}
                      >
                        {itemCount.toLocaleString("fa-IR")} قلم
                      </p>
                    </div>

                    <div className="col-span-2 border-t pt-3 sm:col-span-1 sm:border-0 sm:pt-0">
                      <div
                        className="mb-2 flex items-center gap-1.5 text-xs"
                        style={{ color: "var(--dk-text-light)" }}
                      >
                        <Icon icon="tabler:wallet" className="h-4 w-4" />
                        مبلغ نهایی
                      </div>
                      <p
                        className="text-base font-extrabold"
                        style={{ color: "var(--dk-primary)" }}
                      >
                        {formatPrice(order.total)}{" "}
                        <span className="text-xs font-medium">ریال</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  className="flex items-center justify-between px-4 py-3 sm:px-5"
                  style={{ background: "#FAFAFC" }}
                >
                  <span
                    className="text-xs font-medium"
                    style={{ color: "var(--dk-text-light)" }}
                  >
                    مشاهده جزئیات و پیگیری سفارش
                  </span>

                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full transition group-hover:translate-x-[-3px]"
                    style={{
                      background: "rgba(115,103,240,0.09)",
                      color: "var(--dk-primary)",
                    }}
                  >
                    <Icon icon="tabler:arrow-left" className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
