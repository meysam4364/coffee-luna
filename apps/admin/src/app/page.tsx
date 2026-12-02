"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import JalaliDate from "@/components/JalaliDate";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => (
    <div className="h-[350px] flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Icon icon="tabler:loader-2" className="w-5 h-5 animate-spin" />
        در حال آماده‌سازی نمودار...
      </div>
    </div>
  ),
});

const persianMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

interface Stats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  ordersToday: number;
  revenueToday: number;
  totalShops: number;
  totalCoupons: number;
  recentOrders: {
    id: number;
    orderNumber: string;
    total: number;
    status: string;
    user: { name: string; email: string; family:string };
    createdAt: string;
  }[];
}

interface MonthlySale {
  month: string;
  revenue: number;
}

interface LowStockItem {
  id: number;
  title: string;
  slug: string;
  stock: number;
}

interface ViewedProduct {
  id: number;
  title: string;
  viewCount: number;
}

interface UserReport {
  totalUsers: number;
  newUsers: number;
  activeUsers: number;
}

const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  confirmed: "تأیید شده",
  processing: "در حال پردازش",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  returned: "مرجوع شده",
};

const statusBadge: Record<string, string> = {
  pending: "v-badge-warning",
  confirmed: "v-badge-info",
  processing: "v-badge-primary",
  shipped: "v-badge-secondary",
  delivered: "v-badge-success",
  cancelled: "v-badge-error",
  returned: "v-badge-error",
};

const formatNumber = (value: number | null | undefined) =>
  new Intl.NumberFormat("fa-IR").format(value ?? 0);

const formatMoney = (value: number | null | undefined) =>
  `${formatNumber(value)} ریال`;

function getMonthLabel(month: string) {
  const parts = month.split("-");
  const monthNumber = Number(parts[1]);

  if (monthNumber >= 1 && monthNumber <= 12) {
    return persianMonths[monthNumber - 1];
  }

  return month;
}

function DashboardCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border shadow-sm overflow-hidden ${className}`}
      style={{
        background: "var(--v-card, var(--v-surface, #ffffff))",
        borderColor: "var(--v-border, #e5e7eb)",
      }}
    >
      {children}
    </section>
  );
}

function SectionHeading({
  icon,
  title,
  subtitle,
  color = "#7367F0",
  action,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  color?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
          style={{ background: `${color}18`, color }}
        >
          <Icon icon={icon} className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <h2
            className="text-sm sm:text-base font-bold"
            style={{ color: "var(--v-text)" }}
          >
            {title}
          </h2>

          {subtitle && (
            <p
              className="text-xs mt-1"
              style={{ color: "var(--v-text-secondary)" }}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
  bgColor,
  description,
}: {
  label: string;
  value: string;
  icon: string;
  color: string;
  bgColor: string;
  description?: string;
}) {
  return (
    <div
      className="group rounded-2xl border p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      style={{
        background: "var(--v-card, var(--v-surface, #ffffff))",
        borderColor: "var(--v-border, #e5e7eb)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className="text-xs sm:text-sm font-medium"
            style={{ color: "var(--v-text-secondary)" }}
          >
            {label}
          </p>

          <p
            className="text-xl sm:text-2xl font-extrabold mt-3 break-words"
            style={{ color: "var(--v-text)" }}
          >
            {value}
          </p>

          {description && (
            <p
              className="text-[11px] sm:text-xs mt-2"
              style={{ color: "var(--v-text-secondary)" }}
            >
              {description}
            </p>
          )}
        </div>

        <div
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl shrink-0 flex items-center justify-center transition-transform group-hover:scale-105"
          style={{ background: bgColor, color }}
        >
          <Icon icon={icon} className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function LoadingDashboard() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 w-56 rounded-xl bg-gray-200" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl bg-gray-200"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-[400px] rounded-2xl bg-gray-200" />
        <div className="h-[400px] rounded-2xl bg-gray-200" />
      </div>

      <div className="h-72 rounded-2xl bg-gray-200" />
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [monthlySales, setMonthlySales] = useState<MonthlySale[]>([]);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [mostViewed, setMostViewed] = useState<ViewedProduct[]>([]);
  const [userReport, setUserReport] = useState<UserReport | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statsError, setStatsError] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setStatsError(false);

    const [statsResult, salesResult, stockResult, viewedResult, usersResult] =
      await Promise.allSettled([
        api.get<Stats>("/admin/stats"),
        api.get<MonthlySale[]>("/admin/monthly-sales"),
        api.get<{ products: LowStockItem[] }>(
          "/admin/low-stock?threshold=5"
        ),
        api.get<ViewedProduct[]>("/admin/most-viewed?take=5"),
        api.get<UserReport>("/admin/user-report"),
      ]);

    if (statsResult.status === "fulfilled" && statsResult.value) {
      setStats(statsResult.value);
    } else {
      setStatsError(true);
    }

    if (salesResult.status === "fulfilled" && Array.isArray(salesResult.value)) {
      setMonthlySales(salesResult.value);
    }

    if (stockResult.status === "fulfilled") {
      setLowStock(stockResult.value?.products ?? []);
    }

    if (viewedResult.status === "fulfilled" && Array.isArray(viewedResult.value)) {
      setMostViewed(viewedResult.value);
    }

    if (usersResult.status === "fulfilled" && usersResult.value) {
      setUserReport(usersResult.value);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const revenueData =
    monthlySales.length > 0
      ? monthlySales.map((item) => item.revenue)
      : Array(12).fill(0);

  const revenueMonths =
    monthlySales.length > 0
      ? monthlySales.map((item) => getMonthLabel(item.month))
      : persianMonths;

  if (loading) {
    return <LoadingDashboard />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in" dir="rtl">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: "rgba(115, 103, 240, 0.12)",
                color: "var(--v-primary, #7367F0)",
              }}
            >
              <Icon icon="tabler:layout-dashboard" className="w-7 h-7" />
            </div>

            <div>
              <h1
                className="text-2xl sm:text-3xl font-extrabold"
                style={{ color: "var(--v-text)" }}
              >
                داشبورد مدیریت
              </h1>

              <p
                className="text-sm mt-1"
                style={{ color: "var(--v-text-secondary)" }}
              >
                نمای کلی عملکرد فروشگاه و فعالیت‌های اخیر
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard(true)}
          disabled={refreshing}
          className="v-btn v-btn-secondary flex items-center justify-center gap-2 self-start sm:self-auto"
        >
          <Icon
            icon="tabler:refresh"
            className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "در حال به‌روزرسانی..." : "به‌روزرسانی"}
        </button>
      </header>

      {statsError && (
        <div
          className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            background: "rgba(255, 76, 81, 0.07)",
            borderColor: "rgba(255, 76, 81, 0.25)",
          }}
          role="alert"
        >
          <div className="flex items-center gap-3">
            <Icon
              icon="tabler:alert-circle"
              className="w-5 h-5 shrink-0 text-red-500"
            />
            <p className="text-sm" style={{ color: "var(--v-text)" }}>
              دریافت آمار اصلی با خطا مواجه شد. ممکن است بخشی از اطلاعات نمایش داده نشود.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="text-sm font-semibold text-red-500 shrink-0"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2
            className="text-base font-bold"
            style={{ color: "var(--v-text)" }}
          >
            آمار کلی فروشگاه
          </h2>

          <span
            className="text-xs"
            style={{ color: "var(--v-text-secondary)" }}
          >
            نمای کلی
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="کل فروش"
            value={formatMoney(stats?.totalRevenue)}
            icon="tabler:wallet"
            color="#7367F0"
            bgColor="rgba(115, 103, 240, 0.12)"
            description="مجموع فروش ثبت‌شده"
          />

          <StatCard
            label="درآمد امروز"
            value={formatMoney(stats?.revenueToday)}
            icon="tabler:trending-up"
            color="#28C76F"
            bgColor="rgba(40, 199, 111, 0.12)"
            description="درآمد روز جاری"
          />

          <StatCard
            label="سفارش‌های امروز"
            value={formatNumber(stats?.ordersToday)}
            icon="tabler:shopping-cart"
            color="#00BAD1"
            bgColor="rgba(0, 186, 209, 0.12)"
            description="تعداد سفارش‌های امروز"
          />

          <StatCard
            label="مجموع سفارش‌ها"
            value={formatNumber(stats?.totalOrders)}
            icon="tabler:clipboard-list"
            color="#FF9F43"
            bgColor="rgba(255, 159, 67, 0.12)"
            description="تمام سفارش‌های ثبت‌شده"
          />

          <StatCard
            label="محصولات"
            value={formatNumber(stats?.totalProducts)}
            icon="tabler:package"
            color="#FF9F43"
            bgColor="rgba(255, 159, 67, 0.12)"
          />

          <StatCard
            label="کاربران"
            value={formatNumber(stats?.totalUsers)}
            icon="tabler:users"
            color="#00BAD1"
            bgColor="rgba(0, 186, 209, 0.12)"
          />

          <StatCard
            label="فروشندگان"
            value={formatNumber(stats?.totalShops)}
            icon="tabler:building-store"
            color="#FF4C51"
            bgColor="rgba(255, 76, 81, 0.12)"
          />

          <StatCard
            label="کدهای تخفیف"
            value={formatNumber(stats?.totalCoupons)}
            icon="tabler:ticket"
            color="#808390"
            bgColor="rgba(128, 131, 144, 0.12)"
          />
        </div>
      </section>

      {/* Sales chart and side panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <DashboardCard className="xl:col-span-2">
          <div
            className="px-4 sm:px-6 py-5 border-b"
            style={{ borderColor: "var(--v-border, #e5e7eb)" }}
          >
            <SectionHeading
              icon="tabler:chart-area-line"
              title="نمودار فروش"
              subtitle="مقایسه درآمد ماهانه"
            />
          </div>

          <div className="p-2 sm:p-4" dir="ltr">
            <Chart
              options={{
                chart: {
                  type: "area",
                  toolbar: { show: false },
                  fontFamily: "inherit",
                  animations: { enabled: false },
                  zoom: { enabled: false },
                },
                colors: ["#7367F0"],
                stroke: { curve: "smooth", width: 3 },
                markers: {
                  size: 3,
                  strokeWidth: 0,
                  hover: { size: 5 },
                },
                fill: {
                  type: "gradient",
                  gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.28,
                    opacityTo: 0.02,
                    stops: [0, 90, 100],
                  },
                },
                dataLabels: { enabled: false },
                grid: {
                  borderColor: "var(--v-border, #e5e7eb)",
                  strokeDashArray: 4,
                  padding: { left: 0, right: 8, bottom: 0 },
                },
                xaxis: {
                  categories: revenueMonths,
                  labels: {
                    style: { colors: "#81858b", fontSize: "11px" },
                    rotate: -25,
                    hideOverlappingLabels: true,
                  },
                  axisBorder: { show: false },
                  axisTicks: { show: false },
                  tooltip: { enabled: false },
                },
                yaxis: {
                  labels: {
                    style: { colors: "#81858b", fontSize: "11px" },
                    formatter: (value: number) =>
                      new Intl.NumberFormat("fa-IR", {
                        notation: "compact",
                        maximumFractionDigits: 1,
                      }).format(value),
                  },
                },
                tooltip: {
                  theme: "light",
                  y: {
                    formatter: (value: number) => formatMoney(value),
                  },
                },
                noData: {
                  text: "اطلاعاتی برای نمایش وجود ندارد",
                  align: "center",
                  verticalAlign: "middle",
                },
              }}
              series={[
                {
                  name: "فروش",
                  data: revenueData,
                },
              ]}
              type="area"
              height={320}
            />
          </div>
        </DashboardCard>

        <div className="space-y-6">
          {/* User report */}
          <DashboardCard>
            <div className="p-5">
              <SectionHeading
                icon="tabler:users"
                title="گزارش کاربران"
                subtitle="اطلاعات ۳۰ روز اخیر"
                color="#00BAD1"
              />

              <div className="grid grid-cols-3 gap-2 mt-6">
                {[
                  {
                    label: "کاربران جدید",
                    value: userReport?.newUsers,
                    color: "#7367F0",
                  },
                  {
                    label: "کاربران فعال",
                    value: userReport?.activeUsers,
                    color: "#28C76F",
                  },
                  {
                    label: "مجموع کاربران",
                    value: userReport?.totalUsers,
                    color: "#00BAD1",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl p-3 text-center min-w-0"
                    style={{ background: `${item.color}10` }}
                  >
                    <p
                      className="text-lg sm:text-xl font-extrabold"
                      style={{ color: item.color }}
                    >
                      {formatNumber(item.value)}
                    </p>

                    <p
                      className="text-[10px] sm:text-xs mt-2 leading-5"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </DashboardCard>

          {/* Low stock */}
          <DashboardCard>
            <div className="p-5">
              <SectionHeading
                icon="tabler:alert-triangle"
                title="موجودی رو به اتمام"
                subtitle="محصولات با موجودی کمتر از ۵"
                color="#FF4C51"
                action={
                  <Link
                    href="/inventory"
                    className="text-xs font-semibold whitespace-nowrap"
                    style={{ color: "var(--v-primary)" }}
                  >
                    مشاهده همه
                  </Link>
                }
              />

              {lowStock.length === 0 ? (
                <div className="py-6 text-center">
                  <Icon
                    icon="tabler:circle-check"
                    className="w-8 h-8 mx-auto mb-2 text-green-500"
                  />
                  <p
                    className="text-sm"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    محصولی با موجودی کم یافت نشد.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 mt-5">
                  {lowStock.slice(0, 5).map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            background:
                              product.stock === 0
                                ? "rgba(255, 76, 81, 0.12)"
                                : "rgba(255, 159, 67, 0.12)",
                          }}
                        >
                          <Icon
                            icon="tabler:package"
                            className="w-4 h-4"
                            style={{
                              color:
                                product.stock === 0 ? "#FF4C51" : "#FF9F43",
                            }}
                          />
                        </div>

                        <span
                          className="text-xs font-medium truncate"
                          style={{ color: "var(--v-text)" }}
                          title={product.title}
                        >
                          {product.title}
                        </span>
                      </div>

                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          product.stock === 0
                            ? "text-red-500"
                            : "text-amber-500"
                        }`}
                      >
                        {product.stock === 0
                          ? "ناموجود"
                          : `${formatNumber(product.stock)} عدد`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DashboardCard>

          {/* Most viewed */}
          <DashboardCard>
            <div className="p-5">
              <SectionHeading
                icon="tabler:eye"
                title="پربازدیدترین محصولات"
                subtitle="بر اساس تعداد بازدید"
                color="#7367F0"
              />

              {mostViewed.length === 0 ? (
                <p
                  className="text-sm text-center py-6"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  اطلاعاتی برای نمایش وجود ندارد.
                </p>
              ) : (
                <div className="space-y-4 mt-5">
                  {mostViewed.slice(0, 5).map((product, index) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3"
                    >
                      <div
                        className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold"
                        style={{
                          background:
                            index === 0
                              ? "rgba(115, 103, 240, 0.14)"
                              : "var(--v-hover, #f5f5f8)",
                          color:
                            index === 0
                              ? "var(--v-primary, #7367F0)"
                              : "var(--v-text-secondary)",
                        }}
                      >
                        {formatNumber(index + 1)}
                      </div>

                      <p
                        className="text-xs font-medium truncate flex-1"
                        style={{ color: "var(--v-text)" }}
                        title={product.title}
                      >
                        {product.title}
                      </p>

                      <div
                        className="flex items-center gap-1 text-xs shrink-0"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        <Icon icon="tabler:eye" className="w-4 h-4" />
                        {formatNumber(product.viewCount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DashboardCard>
        </div>
      </div>

      {/* Recent orders */}
      <DashboardCard>
        <div
          className="px-4 sm:px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{ borderColor: "var(--v-border, #e5e7eb)" }}
        >
          <SectionHeading
            icon="tabler:receipt"
            title="آخرین سفارش‌ها"
            subtitle="آخرین سفارش‌های ثبت‌شده در فروشگاه"
            color="#28C76F"
          />

          <Link
            href="/orders"
            className="v-btn v-btn-secondary v-btn-sm inline-flex items-center justify-center gap-2"
          >
            مشاهده همه سفارش‌ها
            <Icon icon="tabler:arrow-left" className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="v-table min-w-[760px] w-full">
            <thead>
              <tr>
                <th>شماره سفارش</th>
                <th>مشتری</th>
                <th>مبلغ سفارش</th>
                <th>وضعیت</th>
                <th>تاریخ ثبت</th>
                <th>جزئیات</th>
              </tr>
            </thead>

            <tbody>
              {stats?.recentOrders?.map((order) => (
                <tr key={order.id}>
                  <td>
                    <span
                      className="font-bold"
                      style={{ color: "var(--v-text)" }}
                    >
                      {order.orderNumber}
                    </span>
                  </td>

                  <td>
                    <div className="flex flex-col gap-1">
                      <span
                        className="text-sm font-medium"
                        style={{ color: "var(--v-text)" }}
                      >
                        {[order.user?.name, order.user?.family].filter(Boolean).join(" ") || "بدون نام"}
                      </span>

                      {order.user?.email && (
                        <span
                          className="text-xs"
                          style={{ color: "var(--v-text-secondary)" }}
                        >
                          {order.user.email}
                        </span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span
                      className="font-semibold whitespace-nowrap"
                      style={{ color: "var(--v-text)" }}
                    >
                      {formatMoney(order.total)}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`v-badge ${
                        statusBadge[order.status] || "v-badge-secondary"
                      }`}
                    >
                      {statusLabels[order.status] || order.status}
                    </span>
                  </td>

                  <td
                    className="text-xs whitespace-nowrap"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    <JalaliDate date={order.createdAt} showTime />
                  </td>

                  <td>
                    <Link
                      href={`/orders/${order.id}`}
                      aria-label={`مشاهده سفارش ${order.orderNumber}`}
                      title="مشاهده جزئیات سفارش"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors hover:bg-gray-100"
                      style={{ color: "var(--v-primary)" }}
                    >
                      <Icon
                        icon="tabler:arrow-up-left"
                        className="w-5 h-5"
                      />
                    </Link>
                  </td>
                </tr>
              ))}

              {(!stats?.recentOrders ||
                stats.recentOrders.length === 0) && (
                <tr>
                  <td colSpan={6}>
                    <div className="py-12 text-center">
                      <div
                        className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                        style={{
                          background: "var(--v-hover, #f5f5f8)",
                          color: "var(--v-text-secondary)",
                        }}
                      >
                        <Icon
                          icon="tabler:shopping-cart-off"
                          className="w-7 h-7"
                        />
                      </div>

                      <p
                        className="text-sm font-semibold"
                        style={{ color: "var(--v-text)" }}
                      >
                        هنوز سفارشی ثبت نشده است.
                      </p>

                      <p
                        className="text-xs mt-2"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        سفارش‌های جدید پس از ثبت در این بخش نمایش داده می‌شوند.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </DashboardCard>
    </div>
  );
}