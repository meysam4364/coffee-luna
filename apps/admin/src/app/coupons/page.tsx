"use client";

import { useEffect, useState, FormEvent } from "react";
import { api } from "@/lib/api";

interface Coupon {
  id: number;
  code: string;
  type: string;
  value: number;
  minOrder: number;
  maxOrder: number | null;
  maxUses: number | null;
  maxUsesPerUser: number;
  maxDiscountAmount: number | null;
  usedCount: number;
  totalDiscount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  applicableProducts: string;
  applicableCategories: string;
  _count?: { usages: number };
}

interface CouponStats {
  totalUsages: number;
  totalDiscount: number;
  usages: Array<{
    user: { name: string };
    order: { orderNumber: string };
    discount: number;
    usedAt: string;
  }>;
}

interface FormData {
  code: string;
  type: string;
  value: string;
  minOrder: string;
  maxOrder: string;
  maxUses: string;
  maxUsesPerUser: string;
  maxDiscountAmount: string;
  startsAt: string;
  expiresAt: string;
  applicableProducts: string;
  applicableCategories: string;
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const buttonClass =
  "rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const defaultForm: FormData = {
  code: "",
  type: "percent",
  value: "",
  minOrder: "0",
  maxOrder: "",
  maxUses: "",
  maxUsesPerUser: "1",
  maxDiscountAmount: "",
  startsAt: "",
  expiresAt: "",
  applicableProducts: "",
  applicableCategories: "",
};

const typeOptions = [
  { value: "percent", label: "درصد" },
  { value: "fixed", label: "مبلغ ثابت" },
  { value: "free_shipping", label: "ارسال رایگان" },
];

const typeLabels: Record<string, string> = {
  percent: "درصد",
  fixed: "ثابت",
  free_shipping: "رایگان",
};

function formatValue(type: string, value: number) {
  if (type === "percent") return `%${value}`;
  if (type === "free_shipping") return "رایگان";
  return `${value.toLocaleString("fa-IR")} ریال`;
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [statsCoupon, setStatsCoupon] = useState<Coupon | null>(null);
  const [statsData, setStatsData] = useState<CouponStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCoupons = async () => {
    try {
      const data = await api.get<Coupon[]>("/coupons");
      setCoupons(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const openCreate = () => {
    setForm(defaultForm);
    setEditingId(null);
    setFormMode("create");
  };

  const openEdit = (c: Coupon) => {
    setForm({
      code: c.code,
      type: c.type,
      value: String(c.value),
      minOrder: String(c.minOrder),
      maxOrder: c.maxOrder != null ? String(c.maxOrder) : "",
      maxUses: c.maxUses !== null ? String(c.maxUses) : "",
      maxUsesPerUser: String(c.maxUsesPerUser),
      maxDiscountAmount:
        c.maxDiscountAmount !== null ? String(c.maxDiscountAmount) : "",
      startsAt: c.startsAt ? c.startsAt.slice(0, 16) : "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 16) : "",
      applicableProducts: c.applicableProducts || "",
      applicableCategories: c.applicableCategories || "",
    });
    setEditingId(c.id);
    setFormMode("edit");
  };

  const cancelForm = () => {
    setFormMode(null);
    setEditingId(null);
    setForm(defaultForm);
  };

  const parseIdList = (input: string): number[] => {
    if (!input) return [];
    if (input.startsWith("[")) {
      try {
        return JSON.parse(input);
      } catch {
        return [];
      }
    }
    return input
      .split(",")
      .map((s) => parseInt(s.trim()))
      .filter((n) => !isNaN(n));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        code: form.code,
        type: form.type,
        value: parseFloat(form.value) || 0,
        minOrder: parseInt(form.minOrder) || 0,
        maxOrder: form.maxOrder.trim()
  ? Number(form.maxOrder)
  : null,
        maxUses: form.maxUses ? parseInt(form.maxUses) : null,
        maxUsesPerUser: parseInt(form.maxUsesPerUser) || 1,
        maxDiscountAmount: form.maxDiscountAmount
          ? parseFloat(form.maxDiscountAmount)
          : null,
        startsAt: form.startsAt || null,
        expiresAt: form.expiresAt || null,
        applicableProducts: parseIdList(form.applicableProducts),
        applicableCategories: parseIdList(form.applicableCategories),
      };

      if (editingId) {
        await api.put(`/coupons/${editingId}`, payload);
      } else {
        await api.post("/coupons", payload);
      }

      cancelForm();
      fetchCoupons();
    } catch {
      alert("خطا در ذخیره تخفیف");
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await api.delete(`/coupons/${id}`);
      setDeleteConfirm(null);
      fetchCoupons();
    } catch {
      alert("خطا در حذف تخفیف");
    }
    setDeleting(false);
  };

  const handleToggle = async (id: number, isActive: boolean) => {
    try {
      await api.put(`/coupons/${id}`, { isActive: !isActive });
      fetchCoupons();
    } catch {
      alert("خطا در تغییر وضعیت");
    }
  };

  const openStats = async (c: Coupon) => {
    setStatsCoupon(c);
    setStatsData(null);
    setStatsLoading(true);
    try {
      const data = await api.get<CouponStats>(`/coupons/${c.id}/stats`);
      setStatsData(data);
    } catch {
      alert("خطا در دریافت آمار");
    }
    setStatsLoading(false);
  };

return (
  <main
    dir="rtl"
    className="min-h-screen space-y-6 bg-slate-50/80 p-4 md:p-6"
  >
    {/* Header */}
    <header className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-800 via-indigo-700 to-blue-600 p-6 text-white shadow-lg shadow-indigo-900/10 md:p-8">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
        <div>
          <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100">
            مدیریت فروش و بازاریابی
          </span>

          <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">
            مدیریت تخفیف‌ها
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-7 text-indigo-100">
            کدهای تخفیف را ایجاد و مدیریت کن و عملکرد آن‌ها را زیر نظر
            داشته باش.
          </p>
        </div>

        <button
          type="button"
          onClick={formMode ? cancelForm : openCreate}
          className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50"
        >
          {formMode ? "بستن فرم" : "+ ایجاد تخفیف جدید"}
        </button>
      </div>

      <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-blue-300/20 blur-3xl" />
    </header>

    {/* Statistics */}
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-blue-700">
            کل تخفیف‌ها
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-xl text-blue-700">
            %
          </span>
        </div>
        <p className="mt-4 text-3xl font-extrabold text-blue-800">
          {coupons.length}
        </p>
        <p className="mt-1 text-xs text-blue-600">
          تعداد کدهای ثبت‌شده
        </p>
      </div>

      <div className="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-emerald-700">
            تخفیف‌های فعال
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-xl text-emerald-700">
            ✓
          </span>
        </div>
        <p className="mt-4 text-3xl font-extrabold text-emerald-800">
          {coupons.filter((c) => c.isActive).length}
        </p>
        <p className="mt-1 text-xs text-emerald-600">
          کدهای فعال
        </p>
      </div>

      <div className="group rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-violet-700">
            تخفیف‌های غیرفعال
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-xl text-violet-700">
            ○
          </span>
        </div>
        <p className="mt-4 text-3xl font-extrabold text-violet-800">
          {coupons.filter((c) => !c.isActive).length}
        </p>
        <p className="mt-1 text-xs text-violet-600">
          کدهای غیرفعال
        </p>
      </div>

      <div className="group rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-amber-700">
            مجموع استفاده‌ها
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl text-amber-700">
            ↗
          </span>
        </div>
        <p className="mt-4 text-3xl font-extrabold text-amber-800">
          {coupons
            .reduce((total, c) => total + (c.usedCount || 0), 0)
            .toLocaleString("fa-IR")}
        </p>
        <p className="mt-1 text-xs text-amber-600">
          تعداد استفاده از کدها
        </p>
      </div>
    </section>

    {/* Create / Edit Form */}
    {formMode && (
      <section className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
        <div className="border-b border-indigo-100 bg-gradient-to-l from-indigo-50 via-blue-50 to-white p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-xl font-bold text-indigo-700">
              %
            </div>

            <div>
              <h2 className="font-bold text-slate-800">
                {editingId ? "ویرایش کد تخفیف" : "ایجاد کد تخفیف جدید"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                اطلاعات و محدودیت‌های کد تخفیف را مشخص کن.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-5 md:p-6">
          {/* Basic Information */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-5 w-1 rounded-full bg-indigo-500" />
              اطلاعات اصلی
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  کد تخفیف
                </span>
                <input
                  type="text"
                  required
                  placeholder="مثلاً OFF20"
                  className={inputClass}
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  نوع تخفیف
                </span>
                <select
                  className={inputClass}
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  {typeOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  مقدار تخفیف
                </span>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="مقدار"
                  className={inputClass}
                  value={form.value}
                  onChange={(e) =>
                    setForm({ ...form, value: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  حداقل مبلغ سفارش
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="بدون محدودیت"
                  className={inputClass}
                  value={form.minOrder}
                  onChange={(e) =>
                    setForm({ ...form, minOrder: e.target.value })
                  }
                />
              </label>
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Limits */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-5 w-1 rounded-full bg-violet-500" />
              محدودیت‌های استفاده
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  حداکثر مبلغ سفارش
                  <span className="mr-1 font-normal text-slate-400">
                    (اختیاری)
                  </span>
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="بدون محدودیت"
                  className={inputClass}
                  value={form.maxOrder}
                  onChange={(e) =>
                    setForm({ ...form, maxOrder: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  حداکثر استفاده کل
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="بدون محدودیت"
                  className={inputClass}
                  value={form.maxUses}
                  onChange={(e) =>
                    setForm({ ...form, maxUses: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  استفاده هر کاربر
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="بدون محدودیت"
                  className={inputClass}
                  value={form.maxUsesPerUser}
                  onChange={(e) =>
                    setForm({ ...form, maxUsesPerUser: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  سقف مبلغ تخفیف
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="بدون محدودیت"
                  className={inputClass}
                  value={form.maxDiscountAmount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maxDiscountAmount: e.target.value,
                    })
                  }
                />
              </label>
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Dates */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-5 w-1 rounded-full bg-emerald-500" />
              زمان اعتبار
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  تاریخ شروع
                </span>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={form.startsAt}
                  onChange={(e) =>
                    setForm({ ...form, startsAt: e.target.value })
                  }
                />
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  تاریخ انقضا
                </span>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={form.expiresAt}
                  onChange={(e) =>
                    setForm({ ...form, expiresAt: e.target.value })
                  }
                />
              </label>
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Products and Categories */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-5 w-1 rounded-full bg-amber-500" />
              محدوده محصولات
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  محصولات مجاز
                </span>
                <input
                  type="text"
                  placeholder="شناسه محصولات با کاما"
                  className={inputClass}
                  value={form.applicableProducts}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      applicableProducts: e.target.value,
                    })
                  }
                />
                <span className="block text-xs text-slate-400">
                  خالی = همه محصولات
                </span>
              </label>

              <label className="space-y-2">
                <span className="block text-xs font-semibold text-slate-600">
                  دسته‌بندی‌های مجاز
                </span>
                <input
                  type="text"
                  placeholder="شناسه دسته‌بندی‌ها با کاما"
                  className={inputClass}
                  value={form.applicableCategories}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      applicableCategories: e.target.value,
                    })
                  }
                />
                <span className="block text-xs text-slate-400">
                  خالی = بدون محدودیت دسته‌بندی
                </span>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={submitting}
              className={buttonClass}
            >
              {submitting
                ? "در حال ذخیره..."
                : editingId
                  ? "ذخیره تغییرات"
                  : "ایجاد تخفیف"}
            </button>

            <button
              type="button"
              onClick={cancelForm}
              className={secondaryButtonClass}
            >
              انصراف
            </button>
          </div>
        </form>
      </section>
    )}

    {/* Coupons List */}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            فهرست کدهای تخفیف
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            مشاهده، ویرایش و مدیریت کدهای تخفیف
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          {coupons.length.toLocaleString("fa-IR")} کد
        </span>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-slate-500">
          در حال بارگذاری اطلاعات...
        </div>
      ) : coupons.length === 0 ? (
        <div className="p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-2xl font-bold text-indigo-500">
            %
          </div>
          <h3 className="mt-4 font-bold text-slate-700">
            هنوز تخفیفی ثبت نشده است
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            اولین کد تخفیف خود را ایجاد کن.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-right text-xs text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    کد تخفیف
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    نوع
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    مقدار
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    سقف تخفیف
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    استفاده
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    حداقل سفارش
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    حداکثر سفارش
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    وضعیت
                  </th>
                  <th className="whitespace-nowrap px-4 py-4 font-semibold">
                    عملیات
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr
                    key={c.id}
                    className="transition hover:bg-blue-50/40"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 font-bold tracking-wide text-indigo-700">
                        {c.code}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {typeLabels[c.type] || c.type}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                      {formatValue(c.type, c.value)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {c.maxDiscountAmount
                        ? `${c.maxDiscountAmount.toLocaleString("fa-IR")} ریال`
                        : "—"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {c.usedCount}
                      {c.maxUses !== null ? `/${c.maxUses}` : "/∞"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {c.minOrder.toLocaleString("fa-IR")}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {c.maxOrder != null
                        ? c.maxOrder.toLocaleString("fa-IR")
                        : "بدون محدودیت"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(c.id, c.isActive)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          c.isActive
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {c.isActive ? "● فعال" : "○ غیرفعال"}
                      </button>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openStats(c)}
                          className="text-xs font-semibold text-blue-600 transition hover:text-blue-800"
                        >
                          آمار
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
                        >
                          ویرایش
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(c.id)}
                          className="text-xs font-semibold text-red-500 transition hover:text-red-700"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid gap-3 p-4 lg:hidden">
            {coupons.map((c) => (
              <article
                key={c.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700">
                    {c.code}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggle(c.id, c.isActive)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      c.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {c.isActive ? "● فعال" : "○ غیرفعال"}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">نوع تخفیف</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {typeLabels[c.type] || c.type}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">مقدار</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {formatValue(c.type, c.value)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">تعداد استفاده</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {c.usedCount}
                      {c.maxUses !== null ? ` / ${c.maxUses}` : " / ∞"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">حداقل سفارش</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {c.minOrder.toLocaleString("fa-IR")}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">حداکثر سفارش</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {c.maxOrder != null
                        ? c.maxOrder.toLocaleString("fa-IR")
                        : "بدون محدودیت"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">سقف تخفیف</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {c.maxDiscountAmount
                        ? c.maxDiscountAmount.toLocaleString("fa-IR")
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openStats(c)}
                    className="flex-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    مشاهده آمار
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="flex-1 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    ویرایش
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(c.id)}
                    className="rounded-lg bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                  >
                    حذف
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>

    {/* Stats Modal */}
    {statsCoupon && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        onClick={() => setStatsCoupon(null)}
      >
        <div
          className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/50 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between bg-gradient-to-l from-indigo-700 to-blue-600 p-5 text-white">
            <div>
              <h3 className="font-bold">آمار کد تخفیف</h3>
              <p className="mt-1 text-sm text-blue-100">
                {statsCoupon.code}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStatsCoupon(null)}
              className="rounded-lg bg-white/15 px-3 py-2 text-xl transition hover:bg-white/25"
            >
              ×
            </button>
          </div>

          <div className="p-5">
            {statsLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                در حال دریافت آمار...
              </div>
            ) : statsData ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <p className="text-xs text-blue-600">
                      تعداد کل استفاده‌ها
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-blue-800">
                      {statsData.totalUsages.toLocaleString("fa-IR")}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-600">
                      مجموع تخفیف داده‌شده
                    </p>
                    <p className="mt-2 text-xl font-extrabold text-emerald-800">
                      {statsData.totalDiscount.toLocaleString("fa-IR")}
                    </p>
                    <p className="mt-1 text-xs text-emerald-600">
                      ریال
                    </p>
                  </div>
                </div>

                {statsData.usages.length > 0 ? (
                  <div>
                    <h4 className="mb-3 font-semibold text-slate-800">
                      آخرین استفاده‌ها
                    </h4>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[450px] text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="px-3 py-3 text-right text-xs font-semibold">
                              کاربر
                            </th>
                            <th className="px-3 py-3 text-right text-xs font-semibold">
                              سفارش
                            </th>
                            <th className="px-3 py-3 text-right text-xs font-semibold">
                              تخفیف
                            </th>
                            <th className="px-3 py-3 text-right text-xs font-semibold">
                              تاریخ
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {statsData.usages.map((u, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="whitespace-nowrap px-3 py-3">
                                {u.user.name}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3">
                                {u.order.orderNumber}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3">
                                {u.discount.toLocaleString("fa-IR")}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">
                                {new Date(u.usedAt).toLocaleDateString("fa-IR")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-400">
                    هنوز استفاده‌ای برای این کد ثبت نشده است.
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    )}

    {/* Delete Confirmation */}
    {deleteConfirm !== null && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        onClick={() => setDeleteConfirm(null)}
      >
        <div
          className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gradient-to-l from-red-50 to-orange-50 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-2xl font-bold text-red-600">
              !
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-800">
              حذف کد تخفیف
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              آیا از حذف این تخفیف اطمینان داری؟ این عملیات قابل بازگشت نیست.
            </p>
          </div>

          <div className="flex gap-3 p-5">
            <button
              type="button"
              onClick={() => handleDelete(deleteConfirm)}
              disabled={deleting}
              className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? "در حال حذف..." : "بله، حذف شود"}
            </button>

            <button
              type="button"
              onClick={() => setDeleteConfirm(null)}
              className={secondaryButtonClass}
            >
              انصراف
            </button>
          </div>
        </div>
      </div>
    )}
  </main>
);
}
