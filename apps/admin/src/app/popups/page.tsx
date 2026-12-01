"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

interface Popup {
  id: number;
  title: string;
  description: string | null;
  image: string | null;
  link: string | null;
  btnText: string | null;
  type: "CENTER" | "BOTTOM_SHEET" | "TOP_BANNER";
  displayMode: "ONCE" | "EACH_VISIT" | "DAILY";
  delay: number;
  startAt: string | null;
  endAt: string | null;
  isActive: boolean;
}

const defaultForm = {
  title: "",
  description: "",
  image: "",
  link: "",
  btnText: "مشاهده",
  type: "CENTER" as "CENTER" | "BOTTOM_SHEET" | "TOP_BANNER",
  displayMode: "ONCE" as "ONCE" | "EACH_VISIT" | "DAILY",
  delay: 3000,
  startAt: "",
  endAt: "",
  isActive: true,
};

const typeLabels: Record<string, string> = {
  CENTER: "مرکز صفحه",
  BOTTOM_SHEET: "پایین ثابت",
  TOP_BANNER: "بنر بالا",
};

const typeColors: Record<string, string> = {
  CENTER: "var(--v-primary)",
  BOTTOM_SHEET: "var(--v-success)",
  TOP_BANNER: "var(--v-warning)",
};

const displayLabels: Record<string, string> = {
  ONCE: "یک بار",
  EACH_VISIT: "هر بازدید",
  DAILY: "روزانه",
};

function formatDate(d?: string | null) {
  if (!d) return "—";

  return new Date(d).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function PopupsPage() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const fetchPopups = () => {
    setLoading(true);
    api
      .get<Popup[]>("/popups")
      .then(setPopups)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPopups();
  }, []);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState("");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("لطفاً یک فایل تصویری انتخاب کنید.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert("حجم تصویر نباید بیشتر از ۵۰ مگابایت باشد.");
      return;
    }

    try {
      setUploadingImage(true);

      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);

      const formData = new FormData();
      formData.append("file", file);

      const uploaded = await api.upload<{
        url: string;
        mediumUrl?: string | null;
        largeUrl?: string | null;
      }>("/upload?sourceType=admin", formData);

      update("image", uploaded.url);
    } catch (err: any) {
      alert(err.message || "آپلود تصویر ناموفق بود.");
      setImagePreview("");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const update = (key: string, value: any) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleEdit = (item: Popup) => {
    setEditingId(item.id);

    setForm({
      title: item.title || "",
      description: item.description || "",
      image: item.image || "",
      link: item.link || "",
      btnText: item.btnText || "مشاهده",
      type: item.type,
      displayMode: item.displayMode,
      delay: item.delay ?? 3000,
      startAt: item.startAt
        ? new Date(item.startAt).toISOString().slice(0, 16)
        : "",
      endAt: item.endAt ? new Date(item.endAt).toISOString().slice(0, 16) : "",
      isActive: item.isActive,
    });

    setImagePreview(item.image ? mediaUrl(item.image) : "");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      alert("عنوان پاپ‌آپ را وارد کنید.");
      return;
    }

    try {
      const payload = {
        title: form.title,
        description: form.description || undefined,
        image: form.image || undefined,
        link: form.link || undefined,
        btnText: form.link ? form.btnText || undefined : undefined,
        type: form.type,
        displayMode: form.displayMode,
        delay: Number(form.delay) || 0,
        startAt: form.startAt || undefined,
        endAt: form.endAt || undefined,
        isActive: form.isActive,
      };

      if (editingId !== null) {
        await api.put(`/popups/${editingId}`, payload);
      } else {
        await api.post("/popups", payload);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(defaultForm);
      setImagePreview("");
      fetchPopups();
    } catch (err: any) {
      alert(err.message || "ذخیره پاپ‌آپ ناموفق بود.");
    }
  };

  const handleToggle = async (item: Popup) => {
    try {
      await api.put(`/popups/${item.id}`, { isActive: !item.isActive });
      fetchPopups();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این پاپ‌آپ اطمینان دارید؟")) return;
    try {
      await api.delete(`/popups/${id}`);
      fetchPopups();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="animate-fade-in max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1
            className="text-xl sm:text-2xl font-bold"
            style={{ color: "var(--v-text)" }}
          >
            مدیریت پاپ‌آپ‌ها
          </h1>

          <p
            className="text-xs sm:text-sm mt-1"
            style={{ color: "var(--v-text-secondary)" }}
          >
            پنجره‌های تبلیغاتی فروشگاه
          </p>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setForm(defaultForm);
            setImagePreview("");
            setShowForm(true);
          }}
          className="v-btn v-btn-primary self-start sm:self-auto"
        >
          <Icon icon="tabler:plus" className="w-4 h-4" />
          افزودن پاپ‌آپ
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : popups.length === 0 ? (
        <div className="v-card p-10 text-center">
          <Icon
            icon="tabler:popup"
            className="w-11 h-11 mx-auto mb-3"
            style={{ color: "var(--v-text-disabled)" }}
          />

          <p className="text-sm" style={{ color: "var(--v-text-secondary)" }}>
            هنوز هیچ پاپ‌آپی ساخته نشده است.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {popups.map((item) => (
            <div
              key={item.id}
              className="v-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              {/* Image */}
              {item.image ? (
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={mediaUrl(item.image)}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />

                  {/* Active status */}
                  <span
                    className={`absolute top-3 right-3 v-badge ${
                      item.isActive ? "v-badge-success" : "v-badge-secondary"
                    }`}
                  >
                    {item.isActive ? "فعال" : "غیرفعال"}
                  </span>
                </div>
              ) : (
                <div
                  className="h-24 flex items-center justify-center relative"
                  style={{
                    background: "var(--v-bg)",
                    borderBottom: "1px solid var(--v-border)",
                  }}
                >
                  <Icon
                    icon="tabler:photo-off"
                    className="w-8 h-8"
                    style={{ color: "var(--v-text-disabled)" }}
                  />

                  <span
                    className={`absolute top-3 right-3 v-badge ${
                      item.isActive ? "v-badge-success" : "v-badge-secondary"
                    }`}
                  >
                    {item.isActive ? "فعال" : "غیرفعال"}
                  </span>
                </div>
              )}

              {/* Card content */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0 flex-1">
                    <h3
                      className="font-bold text-sm truncate"
                      style={{ color: "var(--v-text)" }}
                    >
                      {item.title}
                    </h3>

                    <span
                      className="inline-block v-badge mt-1.5"
                      style={{
                        background: typeColors[item.type],
                        color: "#fff",
                      }}
                    >
                      {typeLabels[item.type]}
                    </span>
                  </div>
                </div>

                {/* Schedule */}
                <div
                  className="rounded-lg px-3 py-2.5 mb-2"
                  style={{
                    background: "var(--v-bg)",
                    border: "1px solid var(--v-border)",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      icon="tabler:calendar-event"
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: "var(--v-primary)" }}
                    />

                    <p
                      className="text-xs truncate"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      {formatDate(item.startAt)} — {formatDate(item.endAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-[11px]"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    {displayLabels[item.displayMode]}
                  </span>

                  <span
                    className="text-[11px]"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    تأخیر: {item.delay}ms
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleEdit(item)}
                    className="v-btn v-btn-secondary v-btn-sm flex-1"
                  >
                    <Icon icon="tabler:edit" className="w-3.5 h-3.5" />
                    ویرایش
                  </button>

                  <button
                    onClick={() => handleToggle(item)}
                    className="v-btn v-btn-sm w-9 px-0"
                    style={{
                      color: item.isActive
                        ? "var(--v-warning)"
                        : "var(--v-primary)",
                    }}
                    title={item.isActive ? "غیرفعال کردن" : "فعال کردن"}
                  >
                    <Icon
                      icon={item.isActive ? "tabler:eye-off" : "tabler:eye"}
                      className="w-3.5 h-3.5"
                    />
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="v-btn v-btn-sm w-9 px-0"
                    style={{ color: "var(--v-error)" }}
                    title="حذف"
                  >
                    <Icon icon="tabler:trash" className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setShowForm(false)}
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div
              className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
              style={{
                background: "var(--v-card)",
                border: "1px solid var(--v-border)",
              }}
            >
              {/* Modal Header */}
              <div
                className="px-5 py-4 flex items-center justify-between border-b"
                style={{ borderColor: "var(--v-border)" }}
              >
                <div>
                  <h3
                    className="text-lg font-bold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {editingId !== null
                      ? "ویرایش پاپ‌آپ"
                      : "افزودن پاپ‌آپ جدید"}
                  </h3>

                  <p
                    className="text-[11px] mt-0.5"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    اطلاعات و زمان‌بندی نمایش پاپ‌آپ
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="v-btn v-btn-sm w-9 h-9 p-0"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  <Icon icon="tabler:x" className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 max-h-[calc(92vh-140px)] overflow-y-auto">
                <div className="space-y-4">
                  {/* Title + Description */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        عنوان
                      </label>

                      <input
                        className="v-input"
                        value={form.title}
                        onChange={(e) => update("title", e.target.value)}
                        placeholder="مثلاً: تخفیف ویژه نوروز"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        توضیحات
                      </label>

                      <input
                        className="v-input"
                        value={form.description}
                        onChange={(e) => update("description", e.target.value)}
                        placeholder="متن داخل پاپ‌آپ"
                      />
                    </div>
                  </div>

                  {/* Image */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        className="text-xs font-medium"
                        style={{ color: "var(--v-text)" }}
                      >
                        تصویر پاپ‌آپ
                      </label>

                      <span
                        className="text-[11px]"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        پیشنهادی: 600×800
                      </span>
                    </div>

                    <label
                      className="relative flex items-center justify-center w-full h-36 rounded-xl border-2 border-dashed cursor-pointer overflow-hidden transition-colors hover:border-[var(--v-primary)]"
                      style={{
                        borderColor: "var(--v-border)",
                        background: "var(--v-bg)",
                      }}
                    >
                      {imagePreview || form.image ? (
                        <>
                          <img
                            src={imagePreview || mediaUrl(form.image)}
                            alt="پیش‌نمایش"
                            className="w-full h-full object-cover"
                          />

                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <span className="text-white text-xs font-medium bg-black/50 px-3 py-1.5 rounded-full">
                              تغییر تصویر
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5">
                          <Icon
                            icon="tabler:photo-plus"
                            className="w-8 h-8"
                            style={{
                              color: "var(--v-text-disabled)",
                            }}
                          />

                          <span
                            className="text-xs font-medium"
                            style={{
                              color: "var(--v-text-secondary)",
                            }}
                          >
                            انتخاب تصویر
                          </span>
                        </div>
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                      />
                    </label>

                    {uploadingImage && (
                      <div
                        className="flex items-center gap-2 mt-2 text-[11px]"
                        style={{
                          color: "var(--v-text-secondary)",
                        }}
                      >
                        <div className="w-3.5 h-3.5 border-2 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
                        در حال آپلود تصویر...
                      </div>
                    )}
                  </div>

                  {/* Link + Button */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        لینک
                      </label>

                      <input
                        className="v-input"
                        value={form.link}
                        onChange={(e) => update("link", e.target.value)}
                        placeholder="https://example.com/landing"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        متن دکمه
                      </label>

                      <input
                        className="v-input"
                        value={form.btnText}
                        onChange={(e) => update("btnText", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Type + Display */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        نوع نمایش
                      </label>

                      <select
                        className="v-select"
                        value={form.type}
                        onChange={(e) => update("type", e.target.value)}
                      >
                        {Object.entries(typeLabels).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        دفعات نمایش
                      </label>

                      <select
                        className="v-select"
                        value={form.displayMode}
                        onChange={(e) => update("displayMode", e.target.value)}
                      >
                        {Object.entries(displayLabels).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Delay */}
                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: "var(--v-text)" }}
                    >
                      تأخیر نمایش
                      <span
                        className="font-normal mr-1"
                        style={{
                          color: "var(--v-text-secondary)",
                        }}
                      >
                        (ms)
                      </span>
                    </label>

                    <input
                      className="v-input"
                      type="number"
                      value={form.delay}
                      onChange={(e) => update("delay", Number(e.target.value))}
                    />
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        شروع
                      </label>

                      <input
                        className="v-input"
                        type="datetime-local"
                        value={form.startAt}
                        onChange={(e) => update("startAt", e.target.value)}
                      />
                    </div>

                    <div>
                      <label
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: "var(--v-text)" }}
                      >
                        پایان
                      </label>

                      <input
                        className="v-input"
                        type="datetime-local"
                        value={form.endAt}
                        onChange={(e) => update("endAt", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Active */}
                  <label
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 cursor-pointer"
                    style={{
                      background: "var(--v-bg)",
                      border: "1px solid var(--v-border)",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        icon={form.isActive ? "tabler:eye" : "tabler:eye-off"}
                        className="w-4 h-4"
                        style={{
                          color: form.isActive
                            ? "var(--v-primary)"
                            : "var(--v-text-secondary)",
                        }}
                      />

                      <span
                        className="text-sm font-medium"
                        style={{ color: "var(--v-text)" }}
                      >
                        پاپ‌آپ فعال باشد
                      </span>
                    </div>

                    <input
                      type="checkbox"
                      className="w-4 h-4"
                      checked={form.isActive}
                      onChange={(e) => update("isActive", e.target.checked)}
                    />
                  </label>
                </div>
              </div>

              {/* Footer */}
              <div
                className="px-5 py-3 border-t flex gap-2"
                style={{ borderColor: "var(--v-border)" }}
              >
                <button
                  onClick={handleSave}
                  className="v-btn v-btn-primary flex-1"
                >
                  {editingId !== null ? "ذخیره تغییرات" : "ایجاد"}
                </button>

                <button
                  onClick={() => setShowForm(false)}
                  className="v-btn v-btn-secondary flex-1"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
