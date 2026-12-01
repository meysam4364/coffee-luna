"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api, API_URL } from "@/lib/api";
import { toJalaliHuman } from "@/lib/date";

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
  pending: "#FF9F43",
  confirmed: "#00BAD1",
  processing: "#7367F0",
  shipped: "#808390",
  delivered: "#28C76F",
  cancelled: "#FF4C51",
  paid: "#28C76F",
};

const statusIcons: Record<string, string> = {
  pending: "tabler:clock",
  confirmed: "tabler:circle-check",
  processing: "tabler:loader",
  shipped: "tabler:truck",
  delivered: "tabler:package",
  cancelled: "tabler:x",
  paid: "tabler:credit-card-check",
};


interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: number | string;
  total: number | string;
  basePrice?: number | string;
  product?: {
    id: number;
    title: string;
    slug: string;
    images?: {
      url: string;
      alt?: string;
    }[];
  } | null;
  variantName?: string | null;
  vendorId?: number;
  vendorName?: string;
}


interface Order {
  serverNow?: string;
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  retryExpiresAt?: string | null;
  total: number;
  shippingCost: number;
  discount: number;
  taxAmount: number;
  createdAt: string;
  items: OrderItem[];
  address?: {
  receiverName?: string;
  phone?: string;
  province?: string;
  city?: string;
  postalCode?: string;
  addressText?: string;
};
  paymentMethod?: string;
  notes?: string;
  trackingCode?: string;
  shippingMethod?: string;
  subtotal?: number;
}

const formatPrice = (value: number) =>
  Number(value || 0).toLocaleString("en-US");

export default function PanelOrderDetail() {
  const router = useRouter();
  const params = useParams();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [paymentGateways, setPaymentGateways] = useState<
  { id: string; name: string }[]
>([]);
const [selectedGateway, setSelectedGateway] = useState("");
const [retryingPayment, setRetryingPayment] = useState(false);
const [paymentError, setPaymentError] = useState("");
const [currentTime, setCurrentTime] = useState(() => Date.now());
const [serverTimeOffset, setServerTimeOffset] = useState(0);

const retryDeadline = order?.retryExpiresAt
  ? new Date(order.retryExpiresAt).getTime()
  : null;

const serverAdjustedTime = currentTime + serverTimeOffset;

const retryTimeLeft =
  retryDeadline !== null && Number.isFinite(retryDeadline)
    ? Math.max(0, retryDeadline - serverAdjustedTime)
    : 0;

const canRetryPayment =
  retryDeadline !== null &&
  Number.isFinite(retryDeadline) &&
  retryTimeLeft > 0;

useEffect(() => {
  if (retryDeadline === null || !Number.isFinite(retryDeadline)) {
    return;
  }

  const timer = window.setInterval(() => {
    const now = Date.now();
    setCurrentTime(now);

    if (now + serverTimeOffset >= retryDeadline) {
      window.clearInterval(timer);
    }
  }, 1000);

  return () => window.clearInterval(timer);
}, [retryDeadline, serverTimeOffset]);



  useEffect(() => {
    api
      .get<Order>(`/orders/${params.id}`)
      .then((data) => {
  console.log("ORDER DETAIL:", data);

  if (data.serverNow) {
    setServerTimeOffset(
      new Date(data.serverNow).getTime() - Date.now()
    );
  }

  setOrder(data);
})
      .catch((err) => {
        console.error("ORDER DETAIL ERROR:", err);
        router.push("/panel/orders");
      })
      .finally(() => setLoading(false));
  }, [params.id, router]);

  useEffect(() => {
  api
    .get<{ id: string; name: string }[]>("/payments/gateways")
    .then((gateways) => {
      const onlineGateways = gateways.filter(
        (gateway) =>
          gateway.id === "zarinpal" || gateway.id === "zibal",
      );

      setPaymentGateways(onlineGateways);

      if (onlineGateways.length > 0) {
        setSelectedGateway(onlineGateways[0].id);
      }
    })
    .catch((error) => {
      console.error("PAYMENT GATEWAYS ERROR:", error);
    });
}, []);

const retryPayment = async () => {
  if (!order || !selectedGateway || retryingPayment || !canRetryPayment) return;

  setRetryingPayment(true);
  setPaymentError("");

  try {
    const response = await api.post(
      `/payments/retry/${order.id}`,
      { gateway: selectedGateway },
    );

    const paymentData = (response as any)?.data ?? response;

    if (
      paymentData?.paymentUrl &&
      /^https?:\/\//.test(paymentData.paymentUrl)
    ) {
      window.location.href = paymentData.paymentUrl;
      return;
    }

    throw new Error("لینک پرداخت معتبر دریافت نشد");
  } catch (error: any) {
    setPaymentError(
      error?.response?.data?.message ||
        error?.message ||
        "خطا در شروع پرداخت مجدد",
    );
  } finally {
    setRetryingPayment(false);
  }
};

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="h-6 w-32 rounded-xl animate-pulse bg-gray-200" />
        <div className="h-32 rounded-2xl animate-pulse bg-gray-200" />
        <div className="h-72 rounded-2xl animate-pulse bg-gray-200" />
      </div>
    );
  }

  if (!order) return null;

  const normalizedStatus = String(order.status || "").toLowerCase();
  const statusColor = statusColors[normalizedStatus] || "#808390";
  const statusLabel = statusLabels[normalizedStatus] || order.status;
  const statusIcon = statusIcons[normalizedStatus] || "tabler:info-circle";

  const isCancelled = normalizedStatus === "cancelled";

const timeline = [
  {
    key: "pending",
    label: "ثبت سفارش",
    icon: "tabler:clipboard-check",
  },
  {
    key: "paid",
    label: "پرداخت",
    icon: "tabler:credit-card-check",
  },
  {
    key: "confirmed",
    label: "تأیید سفارش",
    icon: "tabler:circle-check",
  },
  {
    key: "processing",
    label: "آماده‌سازی",
    icon: "tabler:package",
  },
  {
    key: "shipped",
    label: "تحویل به پست",
    icon: "tabler:truck",
  },
  {
    key: "delivered",
    label: "تحویل شده",
    icon: "tabler:home-check",
  },
];

// برای سفارش پرداخت در محل، مرحله پرداخت آنلاین نمایش داده نمی‌شود.
const showPaidStep =
  normalizedStatus === "pending" ||
  normalizedStatus === "paid" ||
  String(order.paymentStatus || "").toUpperCase() === "PAID";

const visibleTimeline = timeline.filter(
  (step) => step.key !== "paid" || showPaidStep,
);

const statusOrder = visibleTimeline.map((step) => step.key);
const currentIndex = statusOrder.indexOf(normalizedStatus);

  const subtotal =
    order.subtotal ??
    Math.max(
      0,
      order.total - order.shippingCost - order.taxAmount + order.discount,
    );

  const downloadInvoice = async () => {
    if (downloadingInvoice) return;

    setDownloadingInvoice(true);

    try {
     const res = await fetch(`${API_URL}/invoices/${order.id}/download`, {
  credentials: "include",
});

      if (!res.ok) {
        throw new Error("Download failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${order.orderNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert("خطا در دانلود فاکتور");
    } finally {
      setDownloadingInvoice(false);
    }
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto pb-8">
      {/* Back */}
      <Link
        href="/panel/orders"
        className="inline-flex items-center gap-1.5 text-sm mb-5 hover:opacity-70 transition"
        style={{ color: "var(--dk-primary)" }}
      >
        <Icon icon="tabler:arrow-right" className="w-4 h-4" />
        بازگشت به سفارشات
      </Link>

      {/* Header */}
      <div className="rounded-2xl border bg-white p-5 mb-4"
        style={{ borderColor: "var(--dk-border)" }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1
                className="text-xl font-bold"
                style={{ color: "var(--dk-text)" }}
              >
                سفارش {order.orderNumber}
              </h1>

              <span
                className="px-2 py-1 rounded-lg text-[10px] font-medium"
                style={{
                  background: `${statusColor}15`,
                  color: statusColor,
                }}
              >
                {statusLabel}
              </span>
            </div>

            <p
              className="text-xs"
              style={{ color: "var(--dk-text-light)" }}
            >
              ثبت شده در {toJalaliHuman(order.createdAt)}
            </p>
          </div>

          <div
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl"
            style={{
              background: `${statusColor}10`,
              color: statusColor,
            }}
          >
            <Icon icon={statusIcon} className="w-5 h-5" />
            <span className="text-sm font-medium">{statusLabel}</span>
          </div>
        </div>
      </div>

      {/* Order Timeline */}
      {!isCancelled && (
        <div
          className="rounded-2xl border bg-white p-5 mb-4"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <h2 className="font-bold text-sm mb-6">وضعیت سفارش</h2>

          <div className="relative">
            <div className="absolute top-5 right-[10%] left-[10%] h-0.5 bg-gray-100" />

            <div
              className="absolute top-5 right-[10%] h-0.5 transition-all"
              style={{
                background: "var(--dk-primary)",
                width:
                  currentIndex <= 0
                    ? "0%"
                    : `${(currentIndex / (timeline.length - 1)) * 80}%`,
              }}
            />

            <div
  className="relative grid gap-1"
  style={{
    gridTemplateColumns: `repeat(${visibleTimeline.length}, minmax(0, 1fr))`,
  }}
>
              {visibleTimeline.map((step, index) => {
                const active = index <= currentIndex;
                const current = index === currentIndex;

                return (
                  <div
                    key={step.key}
                    className="flex flex-col items-center text-center"
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center border-4 border-white z-10 transition"
                      style={{
                        background: active
                          ? "var(--dk-primary)"
                          : "#f3f4f6",
                        color: active ? "#fff" : "#9ca3af",
                        boxShadow: current
                          ? "0 0 0 4px rgba(115,103,240,0.12)"
                          : "none",
                      }}
                    >
                      <Icon icon={step.icon} className="w-4 h-4" />
                    </div>

                    <span
                      className="text-[10px] sm:text-xs mt-2 font-medium"
                      style={{
                        color: active
                          ? "var(--dk-text)"
                          : "var(--dk-text-light)",
                      }}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Cancelled State */}
      {isCancelled && (
        <div
          className="rounded-2xl border p-4 mb-4 flex items-center gap-3"
          style={{
            borderColor: "rgba(255,76,81,0.2)",
            background: "rgba(255,76,81,0.05)",
          }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "rgba(255,76,81,0.12)" }}
          >
            <Icon
              icon="tabler:circle-x"
              className="w-5 h-5"
              style={{ color: "#FF4C51" }}
            />
          </div>

          <div>
            <p className="text-sm font-bold">این سفارش لغو شده است</p>
            <p
              className="text-xs mt-1"
              style={{ color: "var(--dk-text-light)" }}
            >
              جزئیات سفارش و اطلاعات پرداخت همچنان قابل مشاهده است.
            </p>
          </div>
        </div>
      )}

      {/* Items */}
      <div
        className="rounded-2xl border bg-white mb-4 overflow-hidden"
        style={{ borderColor: "var(--dk-border)" }}
      >
        <div
          className="flex items-center justify-between p-4 border-b"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div>
            <h2 className="font-bold text-sm">کالاهای سفارش</h2>
            <p
              className="text-xs mt-1"
              style={{ color: "var(--dk-text-light)" }}
            >
              {order.items.length} کالا
            </p>
          </div>

          <Icon
            icon="tabler:shopping-bag"
            className="w-5 h-5"
            style={{ color: "var(--dk-text-light)" }}
          />
        </div>

        <div className="divide-y" style={{ borderColor: "var(--dk-border)" }}>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "#f5f5f7" }}
                >
                  <Icon
                    icon="tabler:box"
                    className="w-6 h-6"
                    style={{ color: "var(--dk-text-light)" }}
                  />
                </div> */}

                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-white">
  {item.product?.images?.[0]?.url ? (
    <img
      src={`${item.product.images[0].url}`}
      alt={item.product.images[0].alt || item.product.title}
      className="h-full w-full object-contain"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
      بدون تصویر
    </div>
  )}
</div>

                <div className="min-w-0">
                  <Link
                    href={`/products/${item.product?.slug ?? item.productId}`}
                    className="text-sm font-medium hover:text-[var(--dk-primary)] transition line-clamp-2"
                  >
                    {item.product?.title ?? "کالای سفارش"}
                  </Link>

                  {item.vendorName && (
                    <p
                      className="text-xs mt-1"
                      style={{ color: "var(--dk-text-light)" }}
                    >
                      فروشنده: {item.vendorName}
                    </p>
                  )}

                  <p
                    className="text-xs mt-1"
                    style={{ color: "var(--dk-text-light)" }}
                  >
                    تعداد: {item.quantity}
                  </p>
                </div>
              </div>

              <div className="text-left shrink-0">
                <p className="text-sm font-bold">
                  {formatPrice(Number(item.price))} ریال
                </p>

                {item.quantity > 1 && (
                  <p
                    className="text-[11px] mt-1"
                    style={{ color: "var(--dk-text-light)" }}
                  >
                    {formatPrice(Number(item.total))} ریال
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Price + Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Summary */}
        <div
          className="rounded-2xl border bg-white p-5"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div className="flex items-center gap-2 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(115,103,240,0.1)" }}
            >
              <Icon
                icon="tabler:receipt"
                className="w-5 h-5"
                style={{ color: "var(--dk-primary)" }}
              />
            </div>
            <h2 className="font-bold text-sm">خلاصه پرداخت</h2>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span style={{ color: "var(--dk-text-light)" }}>
                جمع کالاها
              </span>
              <span>{formatPrice(subtotal)} ریال</span>
            </div>

            {order.discount > 0 && (
              <div className="flex justify-between">
                <span style={{ color: "var(--dk-text-light)" }}>
                  تخفیف
                </span>
                <span style={{ color: "#28C76F" }}>
                  -{formatPrice(order.discount)} ریال
                </span>
              </div>
            )}

            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span style={{ color: "var(--dk-text-light)" }}>
                  مالیات بر ارزش افزوده
                </span>
                <span>{formatPrice(order.taxAmount)} ریال</span>
              </div>
            )}

            <div className="flex justify-between">
              <span style={{ color: "var(--dk-text-light)" }}>
                هزینه ارسال
              </span>
              <span>
                {order.shippingCost > 0
                  ? `${formatPrice(order.shippingCost)} ریال`
                  : "رایگان"}
              </span>
            </div>

            <div
              className="flex justify-between items-center font-bold pt-4 mt-3 border-t"
              style={{ borderColor: "var(--dk-border)" }}
            >
              <span>مبلغ نهایی</span>

              <span
                className="text-lg"
                style={{ color: "var(--dk-primary)" }}
              >
                {formatPrice(order.total)} ریال
              </span>
            </div>
          </div>
        </div>

        {/* Delivery Info */}
        <div
          className="rounded-2xl border bg-white p-5"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div className="flex items-center gap-2 mb-5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(40,199,111,0.1)" }}
            >
              <Icon
                icon="tabler:truck"
                className="w-5 h-5"
                style={{ color: "#28C76F" }}
              />
            </div>
            <h2 className="font-bold text-sm">اطلاعات ارسال</h2>
          </div>

          <div className="space-y-4">
            <div className="flex gap-3">
              <Icon
                icon="tabler:map-pin"
                className="w-5 h-5 shrink-0 mt-0.5"
                style={{ color: "var(--dk-text-light)" }}
              />

              <div>
                <p
                  className="text-xs mb-1"
                  style={{ color: "var(--dk-text-light)" }}
                >
                  آدرس تحویل
                </p>
                <div className="text-sm leading-6 space-y-1">
  <p>{order.address?.receiverName || "نام گیرنده ثبت نشده"}</p>
  <p>{order.address?.phone || ""}</p>
  <p>
    {[
      order.address?.province,
      order.address?.city,
      order.address?.addressText,
    ]
      .filter(Boolean)
      .join("، ") || "آدرس ثبت نشده"}
  </p>
  <p>کد پستی: {order.address?.postalCode || "ثبت نشده"}</p>
</div>
              </div>
            </div>

            <div className="flex gap-3">
              <Icon
                icon="tabler:credit-card"
                className="w-5 h-5 shrink-0 mt-0.5"
                style={{ color: "var(--dk-text-light)" }}
              />

              <div>
                <p
                  className="text-xs mb-1"
                  style={{ color: "var(--dk-text-light)" }}
                >
                  روش پرداخت
                </p>
                <p className="text-sm font-medium">
  {String(order.paymentStatus || "").toUpperCase() === "PAID"
    ? order.paymentMethod || "پرداخت شده"
    : String(order.paymentMethod || "").toLowerCase() === "cod"
      ? "پرداخت در محل"
      : "پرداخت نشده"}
</p>
              </div>
            </div>

            {order.shippingMethod && (
              <div className="flex gap-3">
                <Icon
                  icon="tabler:truck-delivery"
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: "var(--dk-text-light)" }}
                />

                <div>
                  <p
                    className="text-xs mb-1"
                    style={{ color: "var(--dk-text-light)" }}
                  >
                    روش ارسال
                  </p>
                  <p className="text-sm">{order.shippingMethod}</p>
                </div>
              </div>
            )}

            {["shipped", "delivered"].includes(normalizedStatus) && (
  <div className="flex gap-3">
    <Icon
      icon="tabler:barcode"
      className="w-5 h-5 shrink-0 mt-0.5"
      style={{ color: "var(--dk-text-light)" }}
    />

    <div className="min-w-0">
      <p
        className="text-xs mb-2"
        style={{ color: "var(--dk-text-light)" }}
      >
        اطلاعات رهگیری مرسوله
      </p>

      {order.trackingCode ? (
        <span
          dir="ltr"
          className="inline-block break-all px-3 py-1.5 rounded-lg text-sm font-bold font-mono"
          style={{ background: "#f5f5f7" }}
        >
          {order.trackingCode}
        </span>
      ) : (
        <p className="text-sm font-medium text-amber-600">
          این سفارش بدون کد رهگیری ارسال شده است.
        </p>
      )}
    </div>
  </div>
)}
          </div>
        </div>
      </div>

      {/* Notes */}
      {order.notes && (
        <div
          className="rounded-2xl border bg-white p-4 mb-4"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <div className="flex gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(255,159,67,0.1)" }}
            >
              <Icon
                icon="tabler:note"
                className="w-5 h-5"
                style={{ color: "#FF9F43" }}
              />
            </div>

            <div>
              <p className="text-sm font-bold mb-1">یادداشت سفارش</p>
              <p
                className="text-sm leading-6"
                style={{ color: "var(--dk-text-light)" }}
              >
                {order.notes}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">

        {String(order.paymentStatus || "").toUpperCase() === "UNPAID" &&
  normalizedStatus === "pending" && (
    <div className="flex-1 space-y-2">
{canRetryPayment ? (
  <p className="text-xs text-amber-600">
    زمان باقی‌مانده برای پرداخت:
    <span className="font-bold" dir="ltr">
      {String(Math.floor(retryTimeLeft / 60000)).padStart(2, "0")}:
      {String(Math.floor((retryTimeLeft % 60000) / 1000)).padStart(2, "0")}
    </span>
  </p>
) : (
  <p className="text-xs text-red-600">
    مهلت پرداخت به پایان رسیده است.
  </p>
)}
      {paymentGateways.length > 0 && (
        <select
          value={selectedGateway}
          onChange={(e) => setSelectedGateway(e.target.value)}
          disabled={retryingPayment}
          className="w-full px-4 py-3 rounded-xl border bg-white text-sm"
          style={{ borderColor: "var(--dk-border)" }}
        >
          {paymentGateways.map((gateway) => (
            <option key={gateway.id} value={gateway.id}>
              {gateway.name}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        onClick={retryPayment}
        disabled={!selectedGateway || retryingPayment || !canRetryPayment}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        style={{ background: "var(--dk-primary)" }}
      >
        <Icon
          icon={retryingPayment ? "tabler:loader-2" : "tabler:credit-card"}
          className={`w-5 h-5 ${retryingPayment ? "animate-spin" : ""}`}
        />
        {retryingPayment ? "در حال انتقال به درگاه..." : "پرداخت مجدد"}
      </button>

      {paymentError && (
        <p className="text-sm text-red-600" role="alert">
          {paymentError}
        </p>
      )}
    </div>
  )}
        {/* <button
          onClick={downloadInvoice}
          disabled={downloadingInvoice}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border transition hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ borderColor: "var(--dk-border)" }}
        >
          <Icon
            icon={
              downloadingInvoice
                ? "tabler:loader-2"
                : "tabler:file-download"
            }
            className={`w-5 h-5 ${downloadingInvoice ? "animate-spin" : ""}`}
          />

          {downloadingInvoice ? "در حال دریافت..." : "دانلود فاکتور PDF"}
        </button> */}

        {(normalizedStatus === "delivered" ||
          normalizedStatus === "cancelled") &&
          order.items.length > 0 && (
            <Link
              href={`/products/${order.items[0].productId}`}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition hover:opacity-90 text-white"
              style={{ background: "var(--dk-primary)" }}
            >
              <Icon icon="tabler:refresh" className="w-5 h-5" />
              خرید مجدد
            </Link>
          )}
      </div>
    </div>
  );
}