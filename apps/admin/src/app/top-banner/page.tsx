"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api, MEDIA_URL } from "@/lib/api";

interface BannerSettings {
  top_banner_image?: string;
  top_banner_link?: string;
  top_banner_active?: string | boolean;
}

export default function TopBannerPage() {
  const [image, setImage] = useState("");
  const [link, setLink] = useState("");
  const [isActive, setIsActive] = useState(false);

  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const mediaUrl = (url: string) => {
    if (!url) return "";

    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `${MEDIA_URL}${url}`;
  };

  // دریافت تنظیمات ذخیره‌شده
  useEffect(() => {
    api
      .get<BannerSettings>("/settings")
      .then((settings) => {
        const savedImage = settings.top_banner_image || "";

        setImage(savedImage);
        setLink(settings.top_banner_link || "");
        setIsActive(
          settings.top_banner_active === true ||
          settings.top_banner_active === "true"
        );

        setImagePreview(mediaUrl(savedImage));
      })
      .catch((error) => {
        console.error("خطا در دریافت تنظیمات بنر:", error);
        alert("دریافت تنظیمات بنر با خطا مواجه شد.");
      })
      .finally(() => setLoading(false));
  }, []);

  // آپلود فایل GIF
  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const isGif =
      file.type === "image/gif" ||
      file.name.toLowerCase().endsWith(".gif");

    if (!isGif) {
      alert("لطفاً فقط فایل GIF انتخاب کنید.");
      e.target.value = "";
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert("حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.");
      e.target.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    try {
      setUploading(true);
      setImagePreview(previewUrl);

      const formData = new FormData();
      formData.append("file", file);

      const uploaded = await api.upload<{
        url: string;
        mediumUrl?: string | null;
        largeUrl?: string | null;
      }>("/upload?sourceType=admin", formData);

      setImage(uploaded.url);
      setImagePreview(mediaUrl(uploaded.url));
    } catch (error: any) {
      URL.revokeObjectURL(previewUrl);
      setImagePreview(image ? mediaUrl(image) : "");
      alert(error.message || "آپلود GIF ناموفق بود.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  // حذف تصویر انتخاب‌شده
  const handleRemoveImage = () => {
    setImage("");
    setImagePreview("");
  };

  // ذخیره تنظیمات
  const handleSave = async () => {
    if (isActive && !image) {
      alert("برای فعال کردن بنر، ابتدا یک فایل GIF آپلود کنید.");
      return;
    }

    try {
      setSaving(true);

      await api.put("/settings", {
        top_banner_image: image,
        top_banner_link: link.trim(),
        top_banner_active: isActive ? "true" : "false",
      });

      alert("تنظیمات بنر با موفقیت ذخیره شد.");
    } catch (error: any) {
      alert(error.message || "ذخیره تنظیمات ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[250px]">
        <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      {/* عنوان صفحه */}
      <div className="mb-6">
        <h1
          className="text-xl sm:text-2xl font-bold"
          style={{ color: "var(--v-text)" }}
        >
          بنر تبلیغاتی بالای هدر
        </h1>

        <p
          className="text-xs sm:text-sm mt-2"
          style={{ color: "var(--v-text-secondary)" }}
        >
          مدیریت تصویر GIF که در بالاترین قسمت سایت و قبل از هدر نمایش داده می‌شود.
        </p>
      </div>

      <div className="v-card p-4 sm:p-6 space-y-6">
        {/* وضعیت نمایش */}
        <div
          className="flex items-center justify-between gap-3 rounded-xl p-4"
          style={{
            background: "var(--v-bg)",
            border: "1px solid var(--v-border)",
          }}
        >
          <div>
            <p
              className="text-sm font-semibold"
              style={{ color: "var(--v-text)" }}
            >
              نمایش بنر در سایت
            </p>

            <p
              className="text-xs mt-1"
              style={{ color: "var(--v-text-secondary)" }}
            >
              با غیرفعال کردن، بنر در سایت نمایش داده نمی‌شود.
            </p>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <span
              className="text-xs font-medium"
              style={{
                color: isActive
                  ? "var(--v-primary)"
                  : "var(--v-text-secondary)",
              }}
            >
              {isActive ? "فعال" : "غیرفعال"}
            </span>

            <input
              type="checkbox"
              className="w-5 h-5"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
          </label>
        </div>

        {/* آپلود GIF */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              className="text-sm font-semibold"
              style={{ color: "var(--v-text)" }}
            >
              تصویر تبلیغاتی GIF
            </label>

            <span
              className="text-[11px]"
              style={{ color: "var(--v-text-secondary)" }}
            >
              فقط GIF ـ حداکثر ۵۰ مگابایت
            </span>
          </div>

          <div
            className="rounded-xl border-2 border-dashed p-3"
            style={{
              borderColor: "var(--v-border)",
              background: "var(--v-bg)",
            }}
          >
            {imagePreview ? (
              <div className="space-y-3">
                <div className="rounded-lg overflow-hidden bg-white">
                  <img
                    src={imagePreview}
                    alt="پیش‌نمایش بنر تبلیغاتی"
                    className="block w-full h-auto max-h-64 object-contain mx-auto"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <label className="v-btn v-btn-secondary v-btn-sm flex-1 cursor-pointer">
                    <Icon
                      icon="tabler:refresh"
                      className="w-4 h-4"
                    />

                    {uploading ? "در حال آپلود..." : "تعویض GIF"}

                    <input
                      type="file"
                      accept="image/gif,.gif"
                      className="hidden"
                      onChange={handleUpload}
                      disabled={uploading}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={uploading}
                    className="v-btn v-btn-sm"
                    style={{ color: "var(--v-error)" }}
                  >
                    <Icon
                      icon="tabler:trash"
                      className="w-4 h-4"
                    />
                    حذف تصویر
                  </button>
                </div>
              </div>
            ) : (
              <label className="block text-center py-8 cursor-pointer">
                <Icon
                  icon="tabler:cloud-upload"
                  className="w-10 h-10 mx-auto mb-3"
                  style={{ color: "var(--v-primary)" }}
                />

                <p
                  className="text-sm font-medium"
                  style={{ color: "var(--v-text)" }}
                >
                  {uploading
                    ? "در حال آپلود GIF..."
                    : "برای انتخاب فایل GIF کلیک کنید"}
                </p>

                <p
                  className="text-xs mt-2"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  فرمت مجاز: GIF
                </p>

                <input
                  type="file"
                  accept="image/gif,.gif"
                  className="hidden"
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* لینک مقصد */}
        <div>
          <label
            className="block text-sm font-semibold mb-2"
            style={{ color: "var(--v-text)" }}
          >
            لینک مقصد بنر
            <span
              className="font-normal text-xs mr-2"
              style={{ color: "var(--v-text-secondary)" }}
            >
              (اختیاری)
            </span>
          </label>

          <input
            type="text"
            className="v-input"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="/products یا https://example.com"
            dir="ltr"
          />

          <p
            className="text-[11px] mt-2"
            style={{ color: "var(--v-text-secondary)" }}
          >
            اگر لینک وارد نشود، بنر قابل کلیک نخواهد بود.
          </p>
        </div>

        {/* راهنما */}
        <div
          className="rounded-xl p-3 flex items-start gap-2"
          style={{
            background: "var(--v-bg)",
            border: "1px solid var(--v-border)",
          }}
        >
          <Icon
            icon="tabler:info-circle"
            className="w-5 h-5 shrink-0"
            style={{ color: "var(--v-primary)" }}
          />

          <p
            className="text-xs leading-6"
            style={{ color: "var(--v-text-secondary)" }}
          >
            بنر در بالای هدر نمایش داده می‌شود. با اسکرول صفحه، بنر از دید خارج می‌شود و هدر به‌صورت چسبان باقی می‌ماند. اگر بنر غیرفعال باشد یا تصویری نداشته باشد، در سایت نمایش داده نمی‌شود.
          </p>
        </div>

        {/* دکمه ذخیره */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || uploading}
            className="v-btn v-btn-primary w-full sm:w-auto"
          >
            <Icon
              icon={saving ? "tabler:loader-2" : "tabler:device-floppy"}
              className={`w-4 h-4 ${saving ? "animate-spin" : ""}`}
            />

            {saving ? "در حال ذخیره..." : "ذخیره تنظیمات بنر"}
          </button>
        </div>
      </div>
    </div>
  );
}