
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

type PaymentResult = {
  success: boolean;
  status: "PENDING" | "PAID" | "FAILED";
  orderNumber: string;
  amount: string;
  referenceId: string | null;
  gateway: string;
};

function StatusIcon({
  type,
}: {
  type: "success" | "error" | "pending" | "loading";
}) {
  const styles = {
    success: "bg-emerald-100 text-emerald-600",
    error: "bg-rose-100 text-rose-600",
    pending: "bg-amber-100 text-amber-600",
    loading: "bg-blue-100 text-blue-600",
  };

  return (
    <div
      className={`flex h-20 w-20 items-center justify-center rounded-full ${styles[type]}`}
    >
      {type === "loading" ? (
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-current border-t-transparent" />
      ) : type === "success" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-10 w-10"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path
            d="m5 12 4.5 4.5L19 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : type === "error" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-10 w-10"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path
            d="M18 6 6 18M6 6l12 12"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-10 w-10"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="9" />
          <path
            d="M12 7v5l3 2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}

const getPaymentStatusText = (status: PaymentResult["status"]) => {
  const statuses: Record<PaymentResult["status"], string> = {
    PAID: "پرداخت شده",
    PENDING: "در انتظار پرداخت",
    FAILED: "پرداخت ناموفق",
  };

  return statuses[status];
};

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const callbackStatus = searchParams.get("status");

  const [result, setResult] = useState<PaymentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

 useEffect(() => {
  if (!token) {
    setLoading(false);
    return;
  }

  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function fetchResult() {
    try {
      const response = await api.get<PaymentResult>(
        `/payments/result?token=${encodeURIComponent(token!)}`,
      );

      if (cancelled) return;

      setResult(response);
      setError("");

      // تا زمان تعیین تکلیف پرداخت، هر ۵ ثانیه استعلام مجدد
      if (response.status === "PENDING") {
        timer = setTimeout(fetchResult, 5000);
      }
    } catch {
      if (cancelled) return;

      setError("ارتباط با سرور موقتاً برقرار نشد. دوباره تلاش می‌کنیم.");
      timer = setTimeout(fetchResult, 5000);
    } finally {
      if (!cancelled) setLoading(false);
    }
  }

  fetchResult();

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
  };
}, [token]);

  const pageClass =
    "relative mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16";

  const buttonClass =
    "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-all duration-200 sm:w-auto";

  if (loading) {
    return (
      <main
        dir="rtl"
        className="flex min-h-[75vh] items-center justify-center bg-slate-50 px-4"
      >
        <div className="w-full max-w-sm rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
          <div className="mb-6 flex justify-center">
            <StatusIcon type="loading" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-800">
            در حال بررسی پرداخت
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-500">
            لطفاً چند لحظه صبر کنید تا نتیجه تراکنش بررسی شود.
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main
        dir="rtl"
        className="flex min-h-[75vh] items-center justify-center bg-slate-50 px-4"
      >
        <div className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-xl shadow-slate-200/50 sm:p-10">
          <div className="mb-6 flex justify-center">
            <StatusIcon type="error" />
          </div>

          <h1 className="text-xl font-extrabold text-slate-800">
            نتیجه پرداخت
          </h1>

          <p className="mt-4 text-sm leading-7 text-slate-500">
            {error}
          </p>

          <a
            href="/panel/orders"
            className={`${buttonClass} mt-8 bg-slate-900 text-white hover:bg-slate-700`}
          >
            مشاهده سفارش‌ها
          </a>
        </div>
      </main>
    );
  }

  if (!token) {
    const messages: Record<string, string> = {
      failed:
        "پرداخت ناموفق بود. مبلغی به عنوان پرداخت تأییدشده ثبت نشده است.",
      pending:
        "پرداخت هنوز تأیید نشده است. لطفاً کمی بعد وضعیت سفارش را بررسی کنید.",
      unavailable:
        "در حال حاضر امکان تأیید پرداخت وجود ندارد. لطفاً بعداً وضعیت سفارش را بررسی کنید.",
    };

    const isPending =
      callbackStatus === "pending" ||
      callbackStatus === "unavailable";

    const message =
      messages[callbackStatus || ""] ||
      "اطلاعات نتیجه پرداخت معتبر نیست.";

    return (
      <main
        dir="rtl"
        className="flex min-h-[75vh] items-center justify-center bg-slate-50 px-4"
      >
        <div className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-xl shadow-slate-200/50 sm:p-10">
          <div className="mb-6 flex justify-center">
            <StatusIcon type={isPending ? "pending" : "error"} />
          </div>

          <h1 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
            {isPending ? "وضعیت پرداخت در انتظار بررسی" : "پرداخت ناموفق"}
          </h1>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-8 text-slate-500">
            {message}
          </p>

          <a
            href="/panel/orders"
            className={`${buttonClass} mt-8 bg-slate-900 text-white hover:bg-slate-700`}
          >
            مشاهده سفارش‌ها
            <span>←</span>
          </a>
        </div>
      </main>
    );
  }

  if (!result) return null;

  const isSuccess = result.status === "PAID";
const isPending = result.status === "PENDING";

  return (
    <main
      dir="rtl"
      className="relative min-h-[80vh] overflow-hidden bg-slate-50"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-emerald-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-blue-100/50 blur-3xl" />

      <div className={pageClass}>
        <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl shadow-slate-200/60">
          {/* Status header */}
          <div
            className={`px-6 pb-8 pt-10 text-center sm:px-10 sm:pt-12 ${
              isSuccess
  ? "bg-emerald-50/70"
  : isPending
    ? "bg-amber-50/70"
    : "bg-rose-50/70"
            }`}
          >
            <div className="mb-5 flex justify-center">
              <StatusIcon
  type={isSuccess ? "success" : isPending ? "pending" : "error"}
/>
            </div>

            <div
              className={`mx-auto mb-3 w-fit rounded-full px-4 py-1.5 text-xs font-bold ${
                isSuccess
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {isSuccess ? "تراکنش موفق" : "تراکنش ناموفق"}
            </div>

            <h1 className="text-xl font-black text-slate-800 sm:text-2xl">
              {isSuccess
  ? "پرداخت با موفقیت انجام شد"
  : isPending
    ? "در انتظار تأیید پرداخت"
    : "پرداخت تأیید نشد"}
            </h1>

            <p className="mt-3 text-sm leading-7 text-slate-500">
              {isSuccess
  ? "سفارش شما با موفقیت ثبت شده است. از خرید شما سپاسگزاریم."
  : isPending
    ? "نتیجه پرداخت هنوز از درگاه دریافت نشده است. لطفاً منتظر بمانید؛ وضعیت سفارش دوباره بررسی خواهد شد."
    : "پرداخت تأیید نشده است. می‌توانید وضعیت سفارش را بررسی کنید."}
            </p>
          </div>

          {/* Order information */}
          <div className="p-5 sm:p-8">
            <div className="mb-5 flex items-center gap-2">
              <div className="h-8 w-1 rounded-full bg-slate-800" />
              <h2 className="font-extrabold text-slate-800">
                جزئیات تراکنش
              </h2>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-slate-500">
                  شماره سفارش
                </span>
                <span className="text-sm font-bold text-slate-800" dir="ltr">
                  {result.orderNumber}
                </span>
              </div>

              <div className="h-px bg-slate-200/70" />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-slate-500">
                  مبلغ پرداختی
                </span>
                <span className="text-base font-black text-slate-900">
                  {Number(result.amount).toLocaleString("fa-IR")}
                  <span className="mr-1 text-xs font-medium text-slate-500">
                    ریال
                  </span>
                </span>
              </div>

              <div className="h-px bg-slate-200/70" />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-slate-500">
                  وضعیت تراکنش
                </span>
                <span
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    isSuccess
  ? "bg-emerald-100 text-emerald-700"
  : isPending
    ? "bg-amber-100 text-amber-700"
    : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {getPaymentStatusText(result.status)}
                </span>
              </div>

              {result.referenceId && (
                <>
                  <div className="h-px bg-slate-200/70" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-slate-500">
                      شماره پیگیری
                    </span>
                    <span
                      className="text-sm font-bold text-slate-800"
                      dir="ltr"
                    >
                      {result.referenceId}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href="/panel/orders"
                className={`${buttonClass} flex-1 bg-slate-900 text-white shadow-lg shadow-slate-900/10 hover:-translate-y-0.5 hover:bg-slate-700`}
              >
                مشاهده سفارش‌ها
                <span>←</span>
              </a>

              <a
                href="/"
                className={`${buttonClass} flex-1 border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50`}
              >
                بازگشت به فروشگاه
              </a>
            </div>

            <p className="mt-6 text-center text-xs leading-6 text-slate-400">
              در صورت وجود هرگونه سؤال درباره سفارش، با پشتیبانی فروشگاه
              تماس بگیرید.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          از اعتماد شما سپاسگزاریم ❤️
        </p>
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <main
          dir="rtl"
          className="flex min-h-[75vh] items-center justify-center bg-slate-50 px-4"
        >
          <div className="text-center">
            <div className="mx-auto mb-5">
              <StatusIcon type="loading" />
            </div>
            <p className="text-sm font-medium text-slate-500">
              در حال بارگذاری نتیجه پرداخت...
            </p>
          </div>
        </main>
      }
    >
      <PaymentResultContent />
    </Suspense>
  );
}
