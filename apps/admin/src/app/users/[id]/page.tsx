
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import JalaliDate from "@/components/JalaliDate";

interface UserDetail {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  orders: {
    id: number;
    orderNumber: string;
    total: number;
    status: string;
    createdAt: string;
  }[];
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "مدیر کل",
  ADMIN: "مدیر",
  VENDOR: "فروشنده",
  CUSTOMER: "مشتری",
};

const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  pending: {
    label: "در انتظار پرداخت",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  paid: {
    label: "پرداخت شده",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  confirmed: {
    label: "تأیید شده",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
  },
  processing: {
    label: "در حال آماده‌سازی",
    className: "bg-violet-50 text-violet-700 ring-violet-200",
  },
  shipped: {
    label: "ارسال شده",
    className: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  },
  delivered: {
    label: "تحویل شده",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  cancelled: {
    label: "لغو شده",
    className: "bg-red-50 text-red-700 ring-red-200",
  },
};

function getStatus(status: string) {
  const normalized = String(status || "").toLowerCase();

  return (
    statusConfig[normalized] || {
      label: status || "نامشخص",
      className: "bg-gray-100 text-gray-600 ring-gray-200",
    }
  );
}

export default function UserDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get<UserDetail>(`/users/${id}`)
      .then((result) => {
        if (active) setUser(result);
      })
      .catch(() => {
        if (active) router.push("/users");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, router]);

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-indigo-600" />
          در حال بارگذاری اطلاعات کاربر...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="mb-3 text-4xl">👤</div>
        <p className="font-semibold text-gray-700">کاربر یافت نشد.</p>
        <Link
          href="/users"
          className="mt-4 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          بازگشت به کاربران
        </Link>
      </div>
    );
  }

  const orders = user.orders || [];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 text-sm text-gray-400">
            مدیریت کاربران / جزئیات کاربر
          </div>
          <h1 className="text-xl font-bold text-gray-800 sm:text-2xl">
            جزئیات کاربر
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            اطلاعات حساب کاربری و سفارش‌های ثبت‌شده
          </p>
        </div>

        <Link
          href="/users"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
        >
          <span>→</span>
          بازگشت به کاربران
        </Link>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-indigo-600 to-indigo-800 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-indigo-100">تعداد سفارش‌ها</p>
              <p className="mt-2 text-3xl font-bold">
                {orders.length.toLocaleString("fa-IR")}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-2xl">
              📦
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">وضعیت حساب کاربری</p>
              <p
                className={`mt-2 text-lg font-bold ${
                  user.isActive ? "text-emerald-600" : "text-red-500"
                }`}
              >
                {user.isActive ? "فعال" : "غیرفعال"}
              </p>
            </div>
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${
                user.isActive ? "bg-emerald-50" : "bg-red-50"
              }`}
            >
              {user.isActive ? "✓" : "×"}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* User Information */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 bg-gray-50/80 px-5 py-4">
            <h2 className="font-bold text-gray-800">اطلاعات کاربر</h2>
            <p className="mt-1 text-xs text-gray-400">
              مشخصات حساب کاربری
            </p>
          </div>

          <div className="p-5">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-2xl font-bold text-indigo-600">
                {user.name?.trim()?.charAt(0) || "؟"}
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-gray-800">
                  {user.name || "بدون نام"}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {roleLabels[user.role] || user.role}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="mb-1 text-xs text-gray-400">شناسه کاربر</p>
                <p className="break-all text-sm font-medium text-gray-700">
                  {user.id}
                </p>
              </div>

              <div className="border-t border-dashed border-gray-100 pt-3">
                <p className="mb-1 text-xs text-gray-400">نام و نام خانوادگی</p>
                <p className="break-words text-sm font-medium text-gray-700">
                  {user.name || "—"}
                </p>
              </div>

              <div className="border-t border-dashed border-gray-100 pt-3">
                <p className="mb-1 text-xs text-gray-400">ایمیل</p>
                <p className="break-all text-sm font-medium text-gray-700" dir="ltr">
                  {user.email || "—"}
                </p>
              </div>

              <div className="border-t border-dashed border-gray-100 pt-3">
                <p className="mb-1 text-xs text-gray-400">شماره موبایل</p>
                <p className="text-sm font-medium text-gray-700" dir="ltr">
                  {user.phone || "—"}
                </p>
              </div>

              <div className="border-t border-dashed border-gray-100 pt-3">
                <p className="mb-1 text-xs text-gray-400">نقش کاربر</p>
                <span className="inline-flex rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
                  {roleLabels[user.role] || user.role}
                </span>
              </div>

              <div className="border-t border-dashed border-gray-100 pt-3">
                <p className="mb-1 text-xs text-gray-400">تاریخ عضویت</p>
                <p className="text-sm font-medium text-gray-700">
                  <JalaliDate date={user.createdAt} showTime />
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Orders */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/80 px-5 py-4">
            <div>
              <h2 className="font-bold text-gray-800">سفارش‌های کاربر</h2>
              <p className="mt-1 text-xs text-gray-400">
                تاریخچه سفارش‌های ثبت‌شده
              </p>
            </div>
            <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600">
              {orders.length.toLocaleString("fa-IR")} سفارش
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 text-3xl">
                📦
              </div>
              <p className="font-semibold text-gray-700">
                هنوز سفارشی ثبت نشده است
              </p>
              <p className="mt-2 text-sm text-gray-400">
                سفارش‌های این کاربر در این قسمت نمایش داده می‌شوند.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 p-4 md:hidden">
                {orders.map((order) => {
                  const status = getStatus(order.status);

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-gray-100 p-4 transition hover:border-indigo-100"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-gray-400">
                            شماره سفارش
                          </p>
                          <p className="mt-1 break-all font-bold text-gray-800">
                            {order.orderNumber}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="my-4 grid grid-cols-2 gap-3 border-y border-dashed border-gray-100 py-3">
                        <div>
                          <p className="text-xs text-gray-400">مبلغ سفارش</p>
                          <p className="mt-1 text-sm font-bold text-gray-800">
                            {Number(order.total || 0).toLocaleString("fa-IR")}
                            <span className="mr-1 text-xs font-normal text-gray-400">
                              تومان
                            </span>
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">تاریخ ثبت</p>
                          <p className="mt-1 text-xs font-medium text-gray-600">
                            <JalaliDate date={order.createdAt} />
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/orders/${order.id}`}
                        className="flex items-center justify-center gap-2 rounded-lg bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
                      >
                        مشاهده جزئیات سفارش
                        <span>←</span>
                      </Link>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-right text-sm">
                  <thead className="bg-gray-50/70 text-xs text-gray-500">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        شناسه
                      </th>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        شماره سفارش
                      </th>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        مبلغ
                      </th>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        وضعیت
                      </th>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        تاریخ
                      </th>
                      <th className="whitespace-nowrap px-4 py-4 font-semibold">
                        عملیات
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {orders.map((order) => {
                      const status = getStatus(order.status);

                      return (
                        <tr
                          key={order.id}
                          className="transition hover:bg-indigo-50/30"
                        >
                          <td className="whitespace-nowrap px-4 py-4 text-gray-500">
                            {order.id}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-800">
                            {order.orderNumber}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 font-medium text-gray-700">
                            {Number(order.total || 0).toLocaleString("fa-IR")}
                            <span className="mr-1 text-xs text-gray-400">
                              تومان
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.className}`}
                            >
                              {status.label}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">
                            <JalaliDate date={order.createdAt} />
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <Link
                              href={`/orders/${order.id}`}
                              className="font-semibold text-indigo-600 transition hover:text-indigo-800"
                            >
                              مشاهده ←
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
