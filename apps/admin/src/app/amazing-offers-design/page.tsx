"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

type BackgroundType = "gradient" | "image" | "solid";

interface AmazingSettings {
  amazing_bg_type: BackgroundType;
  amazing_bg_color1: string;
  amazing_bg_color2: string;
  amazing_bg_image: string;
  amazing_bg_overlay: string;
  amazing_text_color: string;
}

const defaultSettings: AmazingSettings = {
  amazing_bg_type: "gradient",
  amazing_bg_color1: "#9f1830",
  amazing_bg_color2: "#d72843",
  amazing_bg_image: "",
  amazing_bg_overlay: "25",
  amazing_text_color: "#ffffff",
};

export default function AmazingOffersDesignPage() {
  const [settings, setSettings] =
    useState<AmazingSettings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const data = await api.get<any>("/settings");

      setSettings({
        amazing_bg_type: data.amazing_bg_type || "gradient",
        amazing_bg_color1: data.amazing_bg_color1 || "#9f1830",
        amazing_bg_color2: data.amazing_bg_color2 || "#d72843",
        amazing_bg_image: data.amazing_bg_image || "",
        amazing_bg_overlay: data.amazing_bg_overlay || "25",
        amazing_text_color: data.amazing_text_color || "#ffffff",
      });
    } catch (error) {
      console.error("خطا در دریافت تنظیمات:", error);
      showMessage("دریافت تنظیمات با خطا مواجه شد.", "error");
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (
    key: keyof AmazingSettings,
    value: string,
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const showMessage = (
    text: string,
    type: "success" | "error" = "success",
  ) => {
    setMessage(text);
    setMessageType(type);

    setTimeout(() => {
      setMessage("");
    }, 4000);
  };

  const handleUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("لطفاً یک فایل تصویری انتخاب کنید.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showMessage("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.", "error");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("file", file);

      const result = await api.upload<any>(
  "/upload?sourceType=admin",
  formData,
);
      console.log("UPLOAD RESPONSE:", result);

      const imagePath =
        result?.url ||
        result?.path ||
        result?.fileUrl ||
        result?.filename ||
        result?.data?.url ||
        result?.data?.path ||
        "";

      if (!imagePath) {
        throw new Error("آدرس تصویر در پاسخ سرور پیدا نشد.");
      }

      updateSetting("amazing_bg_image", imagePath);
      showMessage("تصویر با موفقیت آپلود شد.");
    } catch (error: any) {
  console.error("خطا در آپلود تصویر:", error);
  console.error("جزئیات پاسخ سرور:", error?.response?.data);

  const errorMessage =
    error?.response?.data?.message ||
    error?.message ||
    "خطای نامشخص در آپلود تصویر";

  showMessage(errorMessage, "error");
} finally {
  setUploading(false);
  event.target.value = "";
}
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      await api.put("/settings", {
        amazing_bg_type: settings.amazing_bg_type,
        amazing_bg_color1: settings.amazing_bg_color1,
        amazing_bg_color2: settings.amazing_bg_color2,
        amazing_bg_image: settings.amazing_bg_image,
        amazing_bg_overlay: settings.amazing_bg_overlay,
        amazing_text_color: settings.amazing_text_color,
      });

      showMessage("تنظیمات با موفقیت ذخیره شد.");
    } catch (error) {
      console.error("خطا در ذخیره تنظیمات:", error);
      showMessage("ذخیره تنظیمات با خطا مواجه شد.", "error");
    } finally {
      setSaving(false);
    }
  };

  const getPreviewBackground = () => {
    switch (settings.amazing_bg_type) {
      case "gradient":
        return `linear-gradient(135deg, ${settings.amazing_bg_color1} 0%, ${settings.amazing_bg_color2} 100%)`;

      case "solid":
        return settings.amazing_bg_color1;

      case "image":
        return settings.amazing_bg_image
          ? `linear-gradient(rgba(0,0,0,${Number(settings.amazing_bg_overlay) / 100}), rgba(0,0,0,${Number(settings.amazing_bg_overlay) / 100})), url("${settings.amazing_bg_image}")`
          : "#9f1830";

      default:
        return "#9f1830";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-[var(--v-primary)] border-t-transparent" />
          <p style={{ color: "var(--v-text-secondary)" }}>
            در حال دریافت تنظیمات...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6" dir="rtl">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl"
              style={{
                background: "rgba(115,103,240,0.12)",
                color: "var(--v-primary)",
              }}
            >
              <Icon icon="tabler:bolt" className="h-6 w-6" />
            </div>

            <div>
              <h1
                className="text-xl font-bold"
                style={{ color: "var(--v-text)" }}
              >
                طراحی پیشنهاد شگفت‌انگیز
              </h1>

              <p
                className="mt-1 text-sm"
                style={{ color: "var(--v-text-secondary)" }}
              >
                ظاهر و پس‌زمینه بخش پیشنهاد شگفت‌انگیز فروشگاه را شخصی‌سازی کنید.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving || uploading}
          className="flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: "var(--v-primary)" }}
        >
          {saving ? (
            <Icon icon="tabler:loader-2" className="h-5 w-5 animate-spin" />
          ) : (
            <Icon icon="tabler:device-floppy" className="h-5 w-5" />
          )}

          {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </button>
      </div>

      {/* Message */}
      {message && (
        <div
          className="flex items-center gap-2 rounded-xl border p-4 text-sm"
          style={{
            background:
              messageType === "success" ? "#f0fdf4" : "#fef2f2",
            borderColor:
              messageType === "success" ? "#bbf7d0" : "#fecaca",
            color:
              messageType === "success" ? "#15803d" : "#dc2626",
          }}
        >
          <Icon
            icon={
              messageType === "success"
                ? "tabler:check-circle"
                : "tabler:alert-circle"
            }
            className="h-5 w-5 shrink-0"
          />
          {message}
        </div>
      )}

      {/* Preview */}
      <div
        className="overflow-hidden rounded-2xl border p-5"
        style={{
          background: "var(--v-card)",
          borderColor: "var(--v-border)",
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            className="font-bold"
            style={{ color: "var(--v-text)" }}
          >
            پیش‌نمایش زنده
          </h2>

          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
            نمایش نمونه
          </span>
        </div>

        <div
          className="relative overflow-hidden rounded-2xl p-5 sm:p-7"
          style={{
            background: getPreviewBackground(),
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: settings.amazing_text_color,
            minHeight: "180px",
          }}
        >
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-black/10 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Icon icon="tabler:bolt" className="h-7 w-7" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold">
                  پیشنهاد شگفت‌انگیز
                </h3>

                <span className="rounded-full bg-white/15 px-3 py-1 text-xs">
                  فرصت محدود
                </span>
              </div>

              <p className="mt-1 text-sm opacity-75">
                تخفیف‌های ویژه با زمان محدود
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex gap-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow"
              >
                <div className="text-center text-gray-400">
                  <Icon
                    icon="tabler:photo"
                    className="mx-auto h-8 w-8"
                  />
                  <span className="mt-1 block text-[10px]">
                    محصول نمونه
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p
          className="mt-3 text-xs"
          style={{ color: "var(--v-text-secondary)" }}
        >
          این پیش‌نمایش نمونه‌ای از ظاهر بخش است؛ کارت‌های واقعی محصولات در صفحه اصلی نمایش داده می‌شوند.
        </p>
      </div>

      {/* Background Type */}
      <div
        className="rounded-2xl border p-5 sm:p-6"
        style={{
          background: "var(--v-card)",
          borderColor: "var(--v-border)",
        }}
      >
        <div className="mb-5">
          <h2
            className="font-bold"
            style={{ color: "var(--v-text)" }}
          >
            نوع پس‌زمینه
          </h2>

          <p
            className="mt-1 text-sm"
            style={{ color: "var(--v-text-secondary)" }}
          >
            مشخص کنید پس‌زمینه بخش پیشنهاد شگفت‌انگیز چگونه نمایش داده شود.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              value: "gradient",
              title: "گرادیانی",
              description: "ترکیب دو رنگ",
              icon: "tabler:color-swatch",
              background: "linear-gradient(135deg,#9f1830,#d72843)",
            },
            {
              value: "image",
              title: "تصویر",
              description: "استفاده از تصویر دلخواه",
              icon: "tabler:photo",
              background: "linear-gradient(135deg,#555,#222)",
            },
            {
              value: "solid",
              title: "رنگ ساده",
              description: "یک رنگ ثابت",
              icon: "tabler:palette",
              background: "#9f1830",
            },
          ].map((item) => {
            const selected = settings.amazing_bg_type === item.value;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  updateSetting(
                    "amazing_bg_type",
                    item.value as BackgroundType,
                  )
                }
                className="rounded-xl border-2 p-3 text-right transition"
                style={{
                  borderColor: selected
                    ? "var(--v-primary)"
                    : "var(--v-border)",
                  background: selected
                    ? "rgba(115,103,240,0.05)"
                    : "transparent",
                }}
              >
                <div
                  className="mb-3 h-16 rounded-lg"
                  style={{ background: item.background }}
                />

                <div className="flex items-center justify-between">
                  <div>
                    <p
                      className="text-sm font-bold"
                      style={{ color: "var(--v-text)" }}
                    >
                      {item.title}
                    </p>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      {item.description}
                    </p>
                  </div>

                  {selected && (
                    <Icon
                      icon="tabler:circle-check-filled"
                      className="h-5 w-5"
                      style={{ color: "var(--v-primary)" }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gradient Settings */}
      {settings.amazing_bg_type === "gradient" && (
        <div
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            background: "var(--v-card)",
            borderColor: "var(--v-border)",
          }}
        >
          <h2
            className="mb-5 font-bold"
            style={{ color: "var(--v-text)" }}
          >
            تنظیم رنگ‌های گرادیان
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <ColorPicker
              label="رنگ اول"
              value={settings.amazing_bg_color1}
              onChange={(value) =>
                updateSetting("amazing_bg_color1", value)
              }
            />

            <ColorPicker
              label="رنگ دوم"
              value={settings.amazing_bg_color2}
              onChange={(value) =>
                updateSetting("amazing_bg_color2", value)
              }
            />
          </div>
        </div>
      )}

      {/* Solid Color */}
      {settings.amazing_bg_type === "solid" && (
        <div
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            background: "var(--v-card)",
            borderColor: "var(--v-border)",
          }}
        >
          <h2
            className="mb-5 font-bold"
            style={{ color: "var(--v-text)" }}
          >
            انتخاب رنگ پس‌زمینه
          </h2>

          <ColorPicker
            label="رنگ پس‌زمینه"
            value={settings.amazing_bg_color1}
            onChange={(value) =>
              updateSetting("amazing_bg_color1", value)
            }
          />
        </div>
      )}

      {/* Image Settings */}
      {settings.amazing_bg_type === "image" && (
        <div
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            background: "var(--v-card)",
            borderColor: "var(--v-border)",
          }}
        >
          <h2
            className="mb-2 font-bold"
            style={{ color: "var(--v-text)" }}
          >
            تصویر پس‌زمینه
          </h2>

          <p
            className="mb-5 text-sm"
            style={{ color: "var(--v-text-secondary)" }}
          >
            تصویر موردنظر خود را انتخاب کنید. تصویر در پس‌زمینه سکشن نمایش داده می‌شود.
          </p>

          <label
            className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition hover:opacity-80"
            style={{
              borderColor: "var(--v-border)",
              background: "var(--v-bg)",
            }}
          >
            {uploading ? (
              <Icon
                icon="tabler:loader-2"
                className="mb-2 h-8 w-8 animate-spin"
                style={{ color: "var(--v-primary)" }}
              />
            ) : (
              <Icon
                icon="tabler:cloud-upload"
                className="mb-2 h-9 w-9"
                style={{ color: "var(--v-primary)" }}
              />
            )}

            <span
              className="text-sm font-semibold"
              style={{ color: "var(--v-text)" }}
            >
              {uploading ? "در حال آپلود تصویر..." : "انتخاب تصویر"}
            </span>

            <span
              className="mt-1 text-xs"
              style={{ color: "var(--v-text-secondary)" }}
            >
              فرمت‌های تصویری، حداکثر ۱۰ مگابایت
            </span>

            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>

          {settings.amazing_bg_image && (
            <div className="mt-4">
              <div className="relative overflow-hidden rounded-xl border">
                <img
                  src={settings.amazing_bg_image}
                  alt="تصویر پس‌زمینه پیشنهاد شگفت‌انگیز"
                  className="h-48 w-full object-cover"
                />

                <button
                  type="button"
                  onClick={() =>
                    updateSetting("amazing_bg_image", "")
                  }
                  className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow"
                >
                  <Icon icon="tabler:trash" className="h-4 w-4" />
                  حذف تصویر
                </button>
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <label
                className="text-sm font-medium"
                style={{ color: "var(--v-text)" }}
              >
                میزان تیرگی تصویر
              </label>

              <span
                className="text-sm font-bold"
                style={{ color: "var(--v-primary)" }}
              >
                {settings.amazing_bg_overlay}٪
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="90"
              step="5"
              value={settings.amazing_bg_overlay}
              onChange={(e) =>
                updateSetting("amazing_bg_overlay", e.target.value)
              }
              className="w-full accent-[var(--v-primary)]"
            />

            <div
              className="mt-1 flex justify-between text-xs"
              style={{ color: "var(--v-text-secondary)" }}
            >
              <span>بدون تیرگی</span>
              <span>تیرگی زیاد</span>
            </div>
          </div>
        </div>
      )}

      {/* Text Color */}
      <div
        className="rounded-2xl border p-5 sm:p-6"
        style={{
          background: "var(--v-card)",
          borderColor: "var(--v-border)",
        }}
      >
        <h2
          className="mb-2 font-bold"
          style={{ color: "var(--v-text)" }}
        >
          رنگ نوشته‌ها
        </h2>

        <p
          className="mb-5 text-sm"
          style={{ color: "var(--v-text-secondary)" }}
        >
          رنگ عنوان و توضیحات بخش پیشنهاد شگفت‌انگیز را انتخاب کنید.
        </p>

        <ColorPicker
          label="رنگ عنوان و توضیحات"
          value={settings.amazing_text_color}
          onChange={(value) =>
            updateSetting("amazing_text_color", value)
          }
        />
      </div>

      {/* Bottom Save */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving || uploading}
          className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          style={{ background: "var(--v-primary)" }}
        >
          <Icon
            icon={saving ? "tabler:loader-2" : "tabler:device-floppy"}
            className={`h-5 w-5 ${saving ? "animate-spin" : ""}`}
          />

          {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
        </button>
      </div>
    </div>
  );
}

function ColorPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        className="mb-2 block text-sm font-medium"
        style={{ color: "var(--v-text)" }}
      >
        {label}
      </label>

      <div
        className="flex items-center gap-3 rounded-xl border p-3"
        style={{
          borderColor: "var(--v-border)",
          background: "var(--v-bg)",
        }}
      >
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent"
        />

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
          dir="ltr"
          maxLength={7}
        />

        <div
          className="h-8 w-8 shrink-0 rounded-lg border"
          style={{
            background: /^#[0-9a-fA-F]{6}$/.test(value)
              ? value
              : "#ffffff",
            borderColor: "var(--v-border)",
          }}
        />
      </div>
    </div>
  );
}