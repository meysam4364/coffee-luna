"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import JalaliDate from "@/components/JalaliDate";

interface OrderItem {
  id: number;
  productId: number;
  product: {
  id: number;
  title: string;
  images?: {
    url: string;
    alt?: string;
  }[];
} | null;
  variantName?: string | null;
description?: string | null;
  quantity: number;
  price: number;
  total: number;
}

interface Payment {
  id: number;
  amount: number;
  status: string;
  gateway: string | null;
  referenceId: string | null;
  paidAt: string | null;
}

interface Address {
  id: number;
  title: string;
  receiverName: string;
  phone: string;
  province: string;
  city: string;
  addressText: string;
  postalCode: string;
}

interface Order {
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  subtotal: number;
  shippingPaymentType: "PREPAID" | "CASH_ON_DELIVERY";
  shippingCost: number;
  discount: number;
  taxAmount: number;
  total: number;
  shippingMethod: string | null;
  trackingCode: string | null;
  address: Address | null;
  notes: string | null;
  user: {
    id: number;
    name: string;
    family:string
    email: string;
    phone: string | null;
  };
  items: OrderItem[];
  payments: Payment[];
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
}

const STATUS_FLOW = [
  "pending",
  "paid",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];
const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  returned: [],
};

const statusLabels: Record<string, string> = {
  pending: "در انتظار تأیید",
  paid: "پرداخت شده",
  confirmed: "تأیید شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  returned: "مرجوعی",
};

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  confirmed: "bg-sky-50 text-sky-700 ring-sky-200",
  processing: "bg-violet-50 text-violet-700 ring-violet-200",
  shipped: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  returned: "bg-rose-50 text-rose-700 ring-rose-200",
};

const paymentStatusLabels: Record<string, string> = {
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  refunded: "مسترد شده",
};

const shippingLabels: Record<string, string> = {
  post_pishtaz: "پست پیشتاز",
  post_sefareshi: "پست سفارشی",
  tipax: "تیپاکس",
  mahax: "ماهکس",
  snapp_box: "اسنپ باکس",
};

const money = (value: number | string) =>
  Number(value || 0).toLocaleString("fa-IR");

function Card({
  title,
  icon,
  children,
  className = "",
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-2xl border border-[var(--v-border)] bg-[var(--v-card)] shadow-sm ${className}`}
    >
      <div className="flex items-center gap-2.5 border-b border-[var(--v-border)] px-4 py-4 sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--v-bg)]">
          <Icon
            icon={icon}
            className="h-5 w-5"
            style={{ color: "var(--v-primary)" }}
          />
        </span>
        <h2 className="font-bold text-sm sm:text-base">{title}</h2>
      </div>

      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function InfoRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 py-1.5 text-sm">
      <span className="shrink-0 text-[var(--v-text-secondary)]">
        {label}
      </span>
      <span className="min-w-0 break-words text-left font-medium">
        {children}
      </span>
    </div>
  );
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [changingStatus, setChangingStatus] = useState(false);
  const [trackingInput, setTrackingInput] = useState("");
  const [allowWithoutTrackingCode, setAllowWithoutTrackingCode] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const result = await api.get<Order>(`/orders/${id}`);
      setOrder({
        ...result,
        status: result.status.toLowerCase(),
        paymentStatus: result.paymentStatus.toLowerCase(),
      });
      setTrackingInput(result.trackingCode || "");
    } catch {
      router.push("/orders");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

const handleStatus = async (newStatus: string) => {
  setChangingStatus(true);

  try {
    await api.put(`/orders/${id}/status`, {
      status: newStatus,
      trackingCode:
        newStatus === "shipped" && !allowWithoutTrackingCode
          ? trackingInput.trim() || undefined
          : undefined,
      allowWithoutTrackingCode:
        newStatus === "shipped" && allowWithoutTrackingCode,
    });

    setAllowWithoutTrackingCode(false);
    await fetchOrder();
  } catch (err: unknown) {
    alert(err instanceof Error ? err.message : "تغییر وضعیت انجام نشد.");
  } finally {
    setChangingStatus(false);
  }
};


  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-32 rounded-2xl bg-[var(--v-bg)]" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-72 rounded-2xl bg-[var(--v-bg)] lg:col-span-2" />
          <div className="h-72 rounded-2xl bg-[var(--v-bg)]" />
        </div>
        <div className="h-56 rounded-2xl bg-[var(--v-bg)]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-[var(--v-border)] bg-[var(--v-card)] px-5 py-16 text-center">
        <Icon
          icon="tabler:shopping-cart-off"
          className="mx-auto mb-3 h-12 w-12"
          style={{ color: "var(--v-text-disabled)" }}
        />
        <h2 className="font-bold">سفارش پیدا نشد</h2>
        <p className="mt-2 text-sm text-[var(--v-text-secondary)]">
          ممکن است سفارش حذف شده باشد یا دسترسی به آن وجود نداشته باشد.
        </p>
        <button
          onClick={() => router.push("/orders")}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--v-primary)] px-4 py-2.5 text-sm font-bold text-white"
        >
          <Icon icon="tabler:arrow-right" className="h-4 w-4" />
          بازگشت به سفارش‌ها
        </button>
      </div>
    );
  }

  const currentIdx = STATUS_FLOW.indexOf(order.status);
  const isCancelled =
    order.status === "cancelled" || order.status === "returned";

  const paymentLabel =
    paymentStatusLabels[order.paymentStatus] || order.paymentStatus;

  const paymentIsPaid = order.paymentStatus === "paid";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full min-w-0 space-y-5 pb-8 animate-fade-in"
    >
      {/* Page Header */}
      <header className="overflow-hidden rounded-2xl border border-[var(--v-border)] bg-[var(--v-card)] shadow-sm">
        <div className="bg-gradient-to-l from-[var(--v-primary)]/10 via-transparent to-transparent p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--v-primary)] text-white shadow-md">
                <Icon icon="tabler:package" className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-extrabold sm:text-2xl">
                  جزئیات سفارش
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-[var(--v-text-secondary)]">
                    شماره سفارش:
                  </span>
                  <span className="break-all font-mono text-sm font-bold">
                    {order.orderNumber}
                  </span>

                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${
                      statusColors[order.status] ||
                      "bg-zinc-100 text-zinc-700 ring-zinc-200"
                    }`}
                  >
                    {statusLabels[order.status] || order.status}
                  </span>
                </div>

                <p className="mt-2 text-xs text-[var(--v-text-secondary)]">
                  تاریخ ثبت: <JalaliDate date={order.createdAt} showTime />
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  window.open(`/api/orders/${order.id}/invoice`, "_blank")
                }
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--v-primary)] px-4 py-2 text-sm font-bold text-white transition hover:opacity-90"
              >
                <Icon icon="tabler:file-download" className="h-4 w-4" />
                دانلود فاکتور
              </button>

              <button
                onClick={() => router.push("/orders")}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--v-border)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--v-bg)]"
              >
                <Icon icon="tabler:arrow-right" className="h-4 w-4" />
                بازگشت
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Order Progress */}
      {!isCancelled && (
        <section className="rounded-2xl border border-[var(--v-border)] bg-[var(--v-card)] p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">روند سفارش</h2>
              <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                وضعیت فعلی سفارش را در مسیر زیر مشاهده کنید.
              </p>
            </div>
            <Icon
              icon="tabler:route"
              className="h-6 w-6 shrink-0"
              style={{ color: "var(--v-primary)" }}
            />
          </div>

          <div className="flex items-start">
            {STATUS_FLOW.map((status, index) => {
              const done = currentIdx >= 0 && index <= currentIdx;
              const active = index === currentIdx;

              return (
                <div
                  key={status}
                  className="flex min-w-0 flex-1 flex-col items-center"
                >
                  <div className="flex w-full items-center">
                    {index > 0 && (
                      <div
                        className="h-1 min-w-1 flex-1 rounded-full"
                        style={{
                          background:
                            currentIdx >= index
                              ? "var(--v-primary)"
                              : "var(--v-border)",
                        }}
                      />
                    )}

                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition sm:h-10 sm:w-10 ${
                        active ? "ring-4 ring-[var(--v-primary)]/15" : ""
                      }`}
                      style={{
                        background: done
                          ? "var(--v-primary)"
                          : "var(--v-bg)",
                        color: done ? "#fff" : "var(--v-text-secondary)",
                        border: done ? "none" : "1px solid var(--v-border)",
                      }}
                    >
                      {done ? (
                        <Icon icon="tabler:check" className="h-4 w-4" />
                      ) : (
                        index + 1
                      )}
                    </div>

                    {index < STATUS_FLOW.length - 1 && (
                      <div
                        className="h-1 min-w-1 flex-1 rounded-full"
                        style={{
                          background:
                            index < currentIdx
                              ? "var(--v-primary)"
                              : "var(--v-border)",
                        }}
                      />
                    )}
                  </div>

                  <span
                    className={`mt-2 max-w-full px-0.5 text-center text-[9px] leading-4 sm:text-xs ${
                      active ? "font-extrabold" : "font-medium"
                    }`}
                    style={{
                      color: done
                        ? "var(--v-text)"
                        : "var(--v-text-secondary)",
                    }}
                  >
                    {statusLabels[status]}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {isCancelled && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          <Icon icon="tabler:alert-triangle" className="h-7 w-7 shrink-0" />
          <div>
            <p className="font-bold">{statusLabels[order.status]}</p>
            <p className="mt-1 text-xs">
              این سفارش در وضعیت عادی پردازش و ارسال قرار ندارد.
            </p>
          </div>
        </div>
      )}

      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        {/* Main Column */}
        <div className="min-w-0 space-y-5 xl:col-span-2">
          {/* Products */}
          <Card title="محصولات سفارش" icon="tabler:shopping-bag">
            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex min-w-0 flex-col gap-3 rounded-xl border border-[var(--v-border)] p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--v-bg)]">
                      <Icon
                        icon="tabler:package"
                        className="h-5 w-5"
                        style={{ color: "var(--v-primary)" }}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold">
                        {item.product?.title || item.description || "محصول بدون نام"}
                      </p>
                      <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                        تنوع: {item.variantName || "بدون تنوع"}
                      </p>
                      <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                        تعداد: {money(item.quantity)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--v-border)] pt-3 sm:min-w-36 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="text-xs text-[var(--v-text-secondary)]">
                      قیمت واحد: {money(item.price)}
                    </div>
                    <div className="text-sm font-extrabold">
                      {money(item.total)}
                      <span className="mr-1 text-[10px] font-normal text-[var(--v-text-secondary)]">
                        ریال
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {order.items.length === 0 && (
                <p className="py-6 text-center text-sm text-[var(--v-text-secondary)]">
                  محصولی برای این سفارش ثبت نشده است.
                </p>
              )}
            </div>
          </Card>

          {/* Change Status */}
          <Card title="مدیریت سفارش" icon="tabler:adjustments">
            <div className="space-y-5">

              {order.status === "processing" && (
  <div className="mb-4 space-y-3 rounded-xl border border-[var(--v-border)] p-3">
    <label className="flex cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={allowWithoutTrackingCode}
        onChange={(e) =>
          setAllowWithoutTrackingCode(e.target.checked)
        }
        disabled={changingStatus}
        className="h-4 w-4 accent-[var(--v-primary)]"
      />

      <span className="text-sm font-medium">
        ارسال سفارش بدون کد رهگیری
      </span>
    </label>

    {!allowWithoutTrackingCode && (
      <div>
        <label
          htmlFor="tracking-code"
          className="mb-2 block text-sm font-bold"
        >
          کد رهگیری مرسوله
        </label>

        <input
          id="tracking-code"
          type="text"
          className="v-input min-h-11 w-full"
          dir="ltr"
          placeholder="مثال: 1234567890"
          value={trackingInput}
          onChange={(e) => setTrackingInput(e.target.value)}
          disabled={changingStatus}
        />

        <p className="mt-2 text-xs text-[var(--v-text-secondary)]">
          برای ارسال سفارش، کد رهگیری را وارد کنید.
        </p>
      </div>
    )}
  </div>
)}


              <div className="border-t border-[var(--v-border)] pt-5">
                <div className="mb-3">
                  <h3 className="text-sm font-bold">تغییر وضعیت سفارش</h3>
                  <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                    با انتخاب هر وضعیت، تغییر در سرور ثبت خواهد شد.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(statusLabels)
  .filter(([key]) => key !== "returned")
  .map(([key, label]) => {
                    const selected = key === order.status;
                    const destructive =
                      key === "cancelled" || key === "returned";
                    const canTransition =
                      (ALLOWED_STATUS_TRANSITIONS[order.status] || []).includes(key) ||
                      (order.status === "pending" &&
                        order.paymentMethod?.toLowerCase() === "cod" &&
                        key === "confirmed");

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          if (
                            !selected &&
                            window.confirm(`وضعیت سفارش به «${label}» تغییر کند؟`)
                          ) {
                            handleStatus(key);
                          }
                        }}
                        disabled={changingStatus || selected || !canTransition}
                        className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          selected
                            ? "border-[var(--v-primary)] bg-[var(--v-primary)]/10 font-bold"
                            : destructive
                              ? "border-red-200 hover:bg-red-50"
                              : "border-[var(--v-border)] hover:bg-[var(--v-bg)]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              selected
                                ? "bg-[var(--v-primary)]"
                                : destructive
                                  ? "bg-red-400"
                                  : "bg-zinc-300"
                            }`}
                          />
                          {label}
                        </span>

                        {selected && (
                          <Icon
                            icon="tabler:check"
                            className="h-4 w-4"
                            style={{ color: "var(--v-primary)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {changingStatus && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-[var(--v-text-secondary)]">
                    <Icon
                      icon="tabler:loader-2"
                      className="h-4 w-4 animate-spin"
                    />
                    در حال ثبت تغییرات...
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Notes */}
          {order.notes && (
            <Card title="توضیحات سفارش" icon="tabler:note">
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--v-text-secondary)]">
                {order.notes}
              </p>
            </Card>
          )}

          {/* Payments */}
          {order.payments?.length > 0 && (
            <Card title="سوابق پرداخت" icon="tabler:credit-card">
              <div className="space-y-3">
                {order.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-col gap-3 rounded-xl border border-[var(--v-border)] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold">
                        {payment.gateway || "درگاه نامشخص"}
                      </p>
                      {payment.referenceId && (
                        <p className="mt-1 break-all font-mono text-xs text-[var(--v-text-secondary)]">
                          شماره مرجع: {payment.referenceId}
                        </p>
                      )}
                      {payment.paidAt && (
                        <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                          <JalaliDate date={payment.paidAt} showTime />
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="text-sm font-extrabold">
                        {money(payment.amount)} ریال
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          payment.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {String(payment.status || "").toLowerCase() === "completed"
  ? "موفق"
  : String(payment.status || "").toLowerCase() === "pending"
    ? "در انتظار پرداخت"
    : String(payment.status || "").toLowerCase() === "failed"
      ? "ناموفق"
      : String(payment.status || "").toLowerCase() === "cancelled"
        ? "لغو شده"
        : payment.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-5">
          {/* Financial Summary */}
          <section className="overflow-hidden rounded-2xl border border-[var(--v-border)] bg-[var(--v-card)] shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-[var(--v-border)] px-4 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--v-bg)]">
                <Icon
                  icon="tabler:receipt"
                  className="h-5 w-5"
                  style={{ color: "var(--v-primary)" }}
                />
              </span>
              <h2 className="font-bold">خلاصه مالی</h2>
            </div>

            <div className="space-y-3 p-4 sm:p-5">
              <InfoRow label="مبلغ کالاها">
                {money(order.subtotal)} ریال
              </InfoRow>

              <InfoRow label="هزینه ارسال">
  {order.shippingPaymentType === "CASH_ON_DELIVERY" ? (
    <span className="text-amber-600">
      پس‌کرایه
      {order.shippingCost > 0 &&
        ` (${money(order.shippingCost)} ریال)`}
    </span>
  ) : order.shippingCost === 0 ? (
    <span className="text-emerald-600">رایگان</span>
  ) : (
    `${money(order.shippingCost)} ریال`
  )}
</InfoRow>

              {order.taxAmount > 0 && (
                <InfoRow label="مالیات">
                  {money(order.taxAmount)} ریال
                </InfoRow>
              )}

              {order.discount > 0 && (
                <InfoRow label="تخفیف">
                  <span className="text-emerald-600">
                    −{money(order.discount)} ریال
                  </span>
                </InfoRow>
              )}

              <div className="border-t border-dashed border-[var(--v-border)] pt-4">
                <p className="text-xs text-[var(--v-text-secondary)]">
                  مبلغ نهایی سفارش
                </p>
                <p
                  className="mt-2 break-words text-2xl font-extrabold"
                  style={{ color: "var(--v-primary)" }}
                >
                  {money(order.total)}
                  <span className="mr-1 text-xs font-medium">ریال</span>
                </p>
              </div>

              <div
                className={`flex items-center justify-between gap-2 rounded-xl p-3 text-sm ${
                  paymentIsPaid
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <Icon
                    icon={
                      paymentIsPaid
                        ? "tabler:circle-check"
                        : "tabler:clock-exclamation"
                    }
                    className="h-4 w-4"
                  />
                  وضعیت پرداخت
                </span>
                <span className="text-xs font-extrabold">{paymentLabel}</span>
              </div>
            </div>
          </section>

          {/* Customer */}
          <Card title="اطلاعات مشتری" icon="tabler:user-circle">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--v-bg)]">
                  <Icon
                    icon="tabler:user"
                    className="h-5 w-5"
                    style={{ color: "var(--v-primary)" }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="break-words font-bold">
                    {[order.user?.name, order.user?.family].filter(Boolean).join(" ") || "نام ثبت نشده"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                    مشتری فروشگاه
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--v-border)] pt-3">
                <InfoRow label="ایمیل">
                  {order.user?.email || "—"}
                </InfoRow>
                <InfoRow label="موبایل">
                  {order.user?.phone || "—"}
                </InfoRow>
              </div>
            </div>
          </Card>

          {/* Shipping */}
          <Card title="اطلاعات ارسال" icon="tabler:truck-delivery">
            <div className="space-y-3 text-sm">
              <InfoRow label="روش ارسال">
                {order.shippingMethod
                  ? shippingLabels[order.shippingMethod] || order.shippingMethod
                  : "مشخص نشده"}
              </InfoRow>

              <InfoRow label="نحوه پرداخت هزینه ارسال">
  {order.shippingPaymentType === "CASH_ON_DELIVERY" ? (
    <span className="font-bold text-amber-600">
      پس‌کرایه؛ دریافت توسط پست هنگام تحویل
    </span>
  ) : (
    <span className="font-bold text-emerald-600">
      پرداخت‌شده در مبلغ سفارش
    </span>
  )}
</InfoRow>

              {["shipped", "delivered"].includes(order.status) && (
  <div className="rounded-xl border border-dashed border-[var(--v-border)] bg-[var(--v-bg)] p-3">
    {order.trackingCode ? (
      <>
        <p className="text-xs text-[var(--v-text-secondary)]">
          کد رهگیری مرسوله
        </p>
        <p dir="ltr" className="mt-2 break-all font-mono font-bold">
          {order.trackingCode}
        </p>
      </>
    ) : (
      <>
        <p className="text-sm font-bold text-amber-600">
          ارسال بدون کد رهگیری
        </p>
        <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
          این سفارش بدون ثبت کد رهگیری ارسال شده است.
        </p>
      </>
    )}
  </div>
)}

              {order.address ? (
                <div className="space-y-2 border-t border-[var(--v-border)] pt-3">
                  <p className="font-bold">
                    {order.address.receiverName}
                  </p>
                  <p className="text-xs text-[var(--v-text-secondary)]">
                    {order.address.phone}
                  </p>
                  <p className="break-words leading-6 text-[var(--v-text-secondary)]">
                    {order.address.province}، {order.address.city}،{" "}
                    {order.address.addressText}
                  </p>
                  <InfoRow label="کد پستی">
                    {order.address.postalCode || "—"}
                  </InfoRow>
                </div>
              ) : (
                <p className="border-t border-[var(--v-border)] pt-3 text-xs text-[var(--v-text-secondary)]">
                  آدرسی برای این سفارش ثبت نشده است.
                </p>
              )}
            </div>
          </Card>

          {/* Timeline */}
          <Card title="زمان‌بندی سفارش" icon="tabler:calendar-time">
            <div className="space-y-4">
              <div className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--v-primary)]" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">ثبت سفارش</p>
                  <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                    <JalaliDate date={order.createdAt} showTime />
                  </p>
                </div>
              </div>

              {order.paidAt && (
                <div className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">پرداخت</p>
                    <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                      <JalaliDate date={order.paidAt} showTime />
                    </p>
                  </div>
                </div>
              )}

              {order.deliveredAt && (
                <div className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">تحویل سفارش</p>
                    <p className="mt-1 text-xs text-[var(--v-text-secondary)]">
                      <JalaliDate date={order.deliveredAt} showTime />
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}