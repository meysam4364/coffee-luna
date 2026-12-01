
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import JalaliDate from "@/components/JalaliDate";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  createdAt: string;
  _count: { orders: number; reviews: number };
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "مدیر کل",
  ADMIN: "مدیر",
  VENDOR: "فروشنده",
  CUSTOMER: "مشتری",
};

const roleBadge: Record<string, string> = {
  SUPER_ADMIN: "v-badge-error",
  ADMIN: "v-badge-primary",
  VENDOR: "v-badge-info",
  CUSTOMER: "v-badge-secondary",
};

const roleStyles: Record<string, string> = {
  SUPER_ADMIN: "bg-red-50 text-red-600 border-red-100",
  ADMIN: "bg-indigo-50 text-indigo-600 border-indigo-100",
  VENDOR: "bg-sky-50 text-sky-600 border-sky-100",
  CUSTOMER: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get<User[]>("/users")
      .then((result) => {
        if (active) setUsers(result);
      })
      .catch((error) => {
        console.error("Failed to load users:", error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const countRole = (role: string) =>
    users.filter((user) => user.role === role).length;

  const stats = [
    {
      title: "کل کاربران",
      value: users.length,
      icon: "tabler:users",
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      title: "مشتریان",
      value: countRole("CUSTOMER"),
      icon: "tabler:user",
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "فروشندگان",
      value: countRole("VENDOR"),
      icon: "tabler:building-store",
      color: "text-sky-600",
      bg: "bg-sky-50",
    },
    {
      title: "مدیران",
      value: countRole("ADMIN") + countRole("SUPER_ADMIN"),
      icon: "tabler:shield-check",
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  const getInitial = (name: string) =>
    name?.trim()?.charAt(0) || "؟";

  const getRoleStyle = (role: string) =>
    roleStyles[role] || "bg-gray-100 text-gray-600 border-gray-200";

  return (
    <div className="animate-fade-in space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ color: "var(--v-text)" }}
          >
            کاربران
          </h1>
          <p
            className="mt-1 text-sm"
            style={{ color: "var(--v-text-secondary)" }}
          >
            مدیریت و مشاهده اطلاعات کاربران فروشگاه
          </p>
        </div>

        <div
          className="flex w-fit items-center gap-2 rounded-xl border px-4 py-2.5 text-sm"
          style={{
            background: "var(--v-card)",
            borderColor: "var(--v-border)",
            color: "var(--v-text-secondary)",
          }}
        >
          <Icon icon="tabler:users" className="h-5 w-5" />
          <span>مدیریت کاربران</span>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
            style={{
              background: "var(--v-card)",
              borderColor: "var(--v-border)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className={`rounded-xl p-2.5 ${stat.bg}`}>
                <Icon
                  icon={stat.icon}
                  className={`h-5 w-5 ${stat.color}`}
                />
              </div>
              <span
                className="text-xs"
                style={{ color: "var(--v-text-secondary)" }}
              >
                {stat.title}
              </span>
            </div>

            <p
              className="mt-4 text-2xl font-bold"
              style={{ color: "var(--v-text)" }}
            >
              {loading ? "—" : stat.value.toLocaleString("fa-IR")}
            </p>
          </div>
        ))}
      </div>

      {/* Users List */}
      <div
        className="overflow-hidden rounded-2xl border shadow-sm"
        style={{
          background: "var(--v-card)",
          borderColor: "var(--v-border)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-4 sm:px-6"
          style={{ borderColor: "var(--v-border)" }}
        >
          <div>
            <h2
              className="font-bold"
              style={{ color: "var(--v-text)" }}
            >
              فهرست کاربران
            </h2>
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--v-text-secondary)" }}
            >
              مشاهده اطلاعات و سفارش‌های کاربران
            </p>
          </div>

          <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600">
            {loading ? "..." : `${users.length.toLocaleString("fa-IR")} کاربر`}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3 p-4 sm:p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl"
                style={{ background: "var(--v-bg)" }}
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50">
              <Icon
                icon="tabler:users-off"
                className="h-8 w-8 text-gray-400"
              />
            </div>
            <p
              className="font-semibold"
              style={{ color: "var(--v-text)" }}
            >
              هیچ کاربری یافت نشد
            </p>
            <p
              className="mt-2 text-sm"
              style={{ color: "var(--v-text-secondary)" }}
            >
              کاربران ثبت‌نام‌شده در این قسمت نمایش داده می‌شوند.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 p-3 md:hidden">
              {users.map((user) => (
                <Link
                  key={user.id}
                  href={`/users/${user.id}`}
                  className="block rounded-xl border p-4 transition active:scale-[0.99]"
                  style={{ borderColor: "var(--v-border)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-600">
                        {getInitial(user.name)}
                      </div>

                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-bold"
                          style={{ color: "var(--v-text)" }}
                        >
                          {user.name || "بدون نام"}
                        </p>
                        <p
                          className="mt-1 truncate text-xs"
                          style={{ color: "var(--v-text-secondary)" }}
                          dir="ltr"
                        >
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <Icon
                      icon="tabler:chevron-left"
                      className="h-5 w-5 shrink-0"
                      style={{ color: "var(--v-text-secondary)" }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"
                    style={{ borderColor: "var(--v-border)" }}
                  >
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${getRoleStyle(user.role)}`}
                    >
                      {roleLabels[user.role] || user.role}
                    </span>

                    <div
                      className="flex items-center gap-1.5 text-xs"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      <Icon icon="tabler:package" className="h-4 w-4" />
                      {user._count.orders.toLocaleString("fa-IR")} سفارش
                    </div>
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    <span>عضویت:</span>
                    <JalaliDate date={user.createdAt} />
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="v-table w-full">
                <thead>
                  <tr>
                    <th>کاربر</th>
                    <th>ایمیل و موبایل</th>
                    <th>نقش</th>
                    <th>سفارش‌ها</th>
                    <th>تاریخ عضویت</th>
                    <th>جزئیات</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="transition hover:bg-black/[0.02]">
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
                            {getInitial(user.name)}
                          </div>
                          <div className="min-w-0">
                            <p
                              className="font-semibold"
                              style={{ color: "var(--v-text)" }}
                            >
                              {user.name || "بدون نام"}
                            </p>
                            <p
                              className="mt-0.5 text-xs"
                              style={{ color: "var(--v-text-secondary)" }}
                            >
                              شناسه: {user.id.toLocaleString("fa-IR")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="space-y-1">
                          <p
                            className="text-sm"
                            style={{ color: "var(--v-text-secondary)" }}
                            dir="ltr"
                          >
                            {user.email}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: "var(--v-text-disabled)" }}
                            dir="ltr"
                          >
                            {user.phone || "—"}
                          </p>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`v-badge ${roleBadge[user.role] || "v-badge-secondary"}`}
                        >
                          {roleLabels[user.role] || user.role}
                        </span>
                      </td>

                      <td>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-gray-600">
                          <Icon icon="tabler:package" className="h-4 w-4" />
                          {user._count.orders.toLocaleString("fa-IR")}
                        </span>
                      </td>

                      <td
                        className="text-xs"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        <JalaliDate date={user.createdAt} />
                      </td>

                      <td>
                        <Link
                          href={`/users/${user.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                        >
                          مشاهده
                          <Icon icon="tabler:arrow-left" className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
