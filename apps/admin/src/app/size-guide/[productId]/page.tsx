
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

type SizeGuide = {
  id: number;
  title: string;
  columns: string[];
  rows: string[][];
  isActive: boolean;
};

type Product = {
  id: number;
  title: string;
  slug: string;
  sizeGuide: SizeGuide | null;
};

const defaultColumns = ["سایز", "دور سینه", "دور کمر", "قد"];
const defaultRows = [
  ["S", "", "", ""],
  ["M", "", "", ""],
  ["L", "", "", ""],
];

export default function SizeGuideEditorPage() {
  const params = useParams();
  const router = useRouter();

  const productId = String(params.productId);

  const [product, setProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState("راهنمای سایزبندی");
  const [columns, setColumns] = useState<string[]>(defaultColumns);
  const [rows, setRows] = useState<string[][]>(defaultRows);
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await api.get<Product>(
        `/size-guide/admin/${productId}`
      );

      setProduct(result);

      if (result.sizeGuide) {
        setTitle(result.sizeGuide.title || "راهنمای سایزبندی");
        setColumns(result.sizeGuide.columns || []);
        setRows(result.sizeGuide.rows || []);
        setIsActive(result.sizeGuide.isActive);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "دریافت اطلاعات محصول با خطا مواجه شد"
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (productId) loadData();
  }, [productId, loadData]);

  const updateColumn = (index: number, value: string) => {
    setColumns((current) =>
      current.map((column, i) => (i === index ? value : column))
    );
  };

  const updateCell = (
    rowIndex: number,
    columnIndex: number,
    value: string
  ) => {
    setRows((current) =>
      current.map((row, i) =>
        i === rowIndex
          ? row.map((cell, j) => (j === columnIndex ? value : cell))
          : row
      )
    );
  };

  const addColumn = () => {
    setColumns((current) => [...current, `ستون ${current.length + 1}`]);
    setRows((current) => current.map((row) => [...row, ""]));
  };

  const removeColumn = (index: number) => {
    if (columns.length <= 1) {
      setError("جدول باید حداقل یک ستون داشته باشد");
      return;
    }

    setColumns((current) => current.filter((_, i) => i !== index));
    setRows((current) =>
      current.map((row) => row.filter((_, i) => i !== index))
    );
    setError("");
  };

  const moveColumn = (index: number, direction: -1 | 1) => {
    const target = index + direction;

    if (target < 0 || target >= columns.length) return;

    setColumns((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

    setRows((current) =>
      current.map((row) => {
        const next = [...row];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      })
    );
  };

  const addRow = () => {
    setRows((current) => [
      ...current,
      Array.from({ length: columns.length }, () => ""),
    ]);
  };

  const removeRow = (index: number) => {
    setRows((current) => current.filter((_, i) => i !== index));
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;

    if (target < 0 || target >= rows.length) return;

    setRows((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const saveGuide = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.put(`/size-guide/admin/${productId}`, {
        title,
        columns,
        rows,
        isActive,
      });

      setSuccess("راهنمای سایزبندی با موفقیت ذخیره شد");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ذخیره راهنمای سایزبندی ناموفق بود"
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteGuide = async () => {
    if (
      !window.confirm(
        "آیا از حذف کامل راهنمای سایزبندی این محصول مطمئن هستید؟"
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      setError("");

      await api.delete(`/size-guide/admin/${productId}`);

      router.push("/size-guide");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حذف راهنمای سایزبندی ناموفق بود"
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div dir="rtl" className="p-6 text-center text-[var(--v-text)]">
        <Icon
          icon="mdi:loading"
          className="mx-auto mb-2 animate-spin text-3xl"
        />
        در حال دریافت اطلاعات...
      </div>
    );
  }

  if (!product) {
    return (
      <div dir="rtl" className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "محصول موردنظر پیدا نشد"}
        </div>
        <Link
          href="/size-guide"
          className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--v-primary)]"
        >
          <Icon icon="mdi:arrow-right" />
          بازگشت به فهرست محصولات
        </Link>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="space-y-6 p-4 md:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/size-guide"
            className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--v-text)] opacity-70 hover:opacity-100"
          >
            <Icon icon="mdi:arrow-right" />
            بازگشت به راهنمای سایزبندی
          </Link>

          <h1 className="text-xl font-bold text-[var(--v-text)]">
            ویرایش راهنمای سایزبندی
          </h1>

          <p className="mt-2 text-sm text-[var(--v-text)] opacity-70">
            محصول: {product.title}
          </p>
        </div>

        <span
          className={`rounded-lg px-3 py-2 text-xs font-medium ${
            isActive
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {isActive ? "راهنما فعال است" : "راهنما غیرفعال است"}
        </span>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* General settings */}
      <section className="v-card space-y-5 rounded-xl border border-[var(--v-border)] bg-[var(--v-bg)] p-5">
        <h2 className="font-bold text-[var(--v-text)]">
          تنظیمات راهنما
        </h2>

        <div>
          <label className="mb-2 block text-sm text-[var(--v-text)]">
            عنوان راهنمای سایزبندی
          </label>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً راهنمای سایزبندی لباس"
            className="v-input w-full rounded-lg border border-[var(--v-border)] bg-transparent px-3 py-3 text-sm text-[var(--v-text)] outline-none focus:border-[var(--v-primary)]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[var(--v-primary)]"
          />
          <span className="text-sm text-[var(--v-text)]">
            نمایش راهنمای سایزبندی در فروشگاه
          </span>
        </label>
      </section>

      {/* Table editor */}
      <section className="v-card space-y-5 rounded-xl border border-[var(--v-border)] bg-[var(--v-bg)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[var(--v-text)]">
              ساختار جدول
            </h2>
            <p className="mt-1 text-xs text-[var(--v-text)] opacity-60">
              عنوان ستون‌ها و مقادیر هر سلول را ویرایش کن.
            </p>
          </div>

          <button
            type="button"
            onClick={addColumn}
            className="v-btn inline-flex items-center gap-2 rounded-lg bg-[var(--v-primary)] px-4 py-2 text-sm text-white"
          >
            <Icon icon="mdi:plus" />
            افزودن ستون
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--v-border)]">
          <table className="w-full min-w-[650px] border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--v-bg)]">
                <th className="w-20 border-b border-l border-[var(--v-border)] p-3 text-center text-[var(--v-text)]">
                  ردیف
                </th>

                {columns.map((column, index) => (
                  <th
                    key={index}
                    className="min-w-36 border-b border-l border-[var(--v-border)] p-2"
                  >
                    <input
                      value={column}
                      onChange={(e) =>
                        updateColumn(index, e.target.value)
                      }
                      className="w-full rounded-md border border-[var(--v-border)] bg-transparent p-2 text-center text-sm text-[var(--v-text)] outline-none focus:border-[var(--v-primary)]"
                      placeholder="عنوان ستون"
                    />

                    <div className="mt-2 flex justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveColumn(index, -1)}
                        disabled={index === 0}
                        title="انتقال به راست"
                        className="rounded p-1 text-[var(--v-text)] hover:bg-black/5 disabled:opacity-20"
                      >
                        <Icon icon="mdi:arrow-right" />
                      </button>

                      <button
                        type="button"
                        onClick={() => moveColumn(index, 1)}
                        disabled={index === columns.length - 1}
                        title="انتقال به چپ"
                        className="rounded p-1 text-[var(--v-text)] hover:bg-black/5 disabled:opacity-20"
                      >
                        <Icon icon="mdi:arrow-left" />
                      </button>

                      <button
                        type="button"
                        onClick={() => removeColumn(index)}
                        title="حذف ستون"
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                      >
                        <Icon icon="mdi:delete-outline" />
                      </button>
                    </div>
                  </th>
                ))}

                <th className="w-24 border-b border-[var(--v-border)] p-2 text-center text-[var(--v-text)]">
                  عملیات
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="border-b border-[var(--v-border)] last:border-0"
                >
                  <td className="border-l border-[var(--v-border)] p-2 text-center text-[var(--v-text)]">
                    {rowIndex + 1}
                  </td>

                  {columns.map((_, columnIndex) => (
                    <td
                      key={columnIndex}
                      className="border-l border-[var(--v-border)] p-2"
                    >
                      <input
                        value={row[columnIndex] ?? ""}
                        onChange={(e) =>
                          updateCell(
                            rowIndex,
                            columnIndex,
                            e.target.value
                          )
                        }
                        className="w-full min-w-24 rounded-md border border-[var(--v-border)] bg-transparent px-2 py-2 text-center text-sm text-[var(--v-text)] outline-none focus:border-[var(--v-primary)]"
                        placeholder="مقدار"
                      />
                    </td>
                  ))}

                  <td className="p-2">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveRow(rowIndex, -1)}
                        disabled={rowIndex === 0}
                        title="انتقال به بالا"
                        className="rounded p-1 text-[var(--v-text)] hover:bg-black/5 disabled:opacity-20"
                      >
                        <Icon icon="mdi:arrow-up" />
                      </button>

                      <button
                        type="button"
                        onClick={() => moveRow(rowIndex, 1)}
                        disabled={rowIndex === rows.length - 1}
                        title="انتقال به پایین"
                        className="rounded p-1 text-[var(--v-text)] hover:bg-black/5 disabled:opacity-20"
                      >
                        <Icon icon="mdi:arrow-down" />
                      </button>

                      <button
                        type="button"
                        onClick={() => removeRow(rowIndex)}
                        title="حذف ردیف"
                        className="rounded p-1 text-red-500 hover:bg-red-50"
                      >
                        <Icon icon="mdi:delete-outline" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="p-8 text-center text-sm text-[var(--v-text)] opacity-60"
                  >
                    هنوز ردیفی به جدول اضافه نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--v-border)] px-4 py-2 text-sm text-[var(--v-text)] hover:bg-black/5"
        >
          <Icon icon="mdi:plus" />
          افزودن ردیف
        </button>
      </section>

      {/* Preview */}
      <section className="v-card space-y-4 rounded-xl border border-[var(--v-border)] bg-[var(--v-bg)] p-5">
        <h2 className="font-bold text-[var(--v-text)]">
          پیش‌نمایش جدول
        </h2>

        <div className="overflow-x-auto rounded-lg border border-[var(--v-border)]">
          <table className="w-full min-w-[500px] border-collapse text-sm">
            <thead>
              <tr className="bg-black/5">
                {columns.map((column, index) => (
                  <th
                    key={index}
                    className="border-b border-l border-[var(--v-border)] p-3 text-center font-bold text-[var(--v-text)]"
                  >
                    {column || "بدون عنوان"}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {columns.map((_, columnIndex) => (
                    <td
                      key={columnIndex}
                      className="border-b border-l border-[var(--v-border)] p-3 text-center text-[var(--v-text)]"
                    >
                      {row[columnIndex] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
        <button
          type="button"
          onClick={deleteGuide}
          disabled={deleting || !product.sizeGuide}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {deleting ? (
            <Icon icon="mdi:loading" className="animate-spin" />
          ) : (
            <Icon icon="mdi:delete-outline" />
          )}
          حذف راهنما
        </button>

        <button
          type="button"
          onClick={saveGuide}
          disabled={saving || columns.length === 0}
          className="v-btn inline-flex items-center gap-2 rounded-lg bg-[var(--v-primary)] px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Icon icon="mdi:loading" className="animate-spin" />
          ) : (
            <Icon icon="mdi:content-save-outline" />
          )}
          {saving ? "در حال ذخیره..." : "ذخیره راهنمای سایزبندی"}
        </button>
      </div>
    </div>
  );
}
