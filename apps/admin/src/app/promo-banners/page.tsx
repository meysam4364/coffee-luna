"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

import { api, API_URL } from "@/lib/api";

interface PromoBanner {
  id: number;
  badge: string | null;
  title: string | null;
  description: string | null;
  image: string | null;
  buttonText: string | null;
  link: string | null;
  sortOrder: number;
  isActive: boolean;
}

const mediaUrl = (url: string | null) => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  const baseUrl = API_URL.replace(/\/api\/v1\/?$/, "");

  return `${baseUrl}${url}`;
};

export default function PromoBannersPage() {
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<PromoBanner | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    badge: "",
    title: "",
    description: "",
    image: "",
    buttonText: "",
    link: "",
    sortOrder: 0,
    isActive: true,
  });

  // =========================
  // Load banners
  // =========================

  const loadBanners = async () => {
    try {
      setLoading(true);

      const data = await api.get<PromoBanner[]>("/promo-banners");

      setBanners(data);
    } catch (error) {
      console.error(error);
      alert("خطا در دریافت بنرها");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  // =========================
  // Reset form
  // =========================

  const resetForm = () => {
    setEditing(null);

    setForm({
      badge: "",
      title: "",
      description: "",
      image: "",
      buttonText: "",
      link: "",
      sortOrder: 0,
      isActive: true,
    });
  };

  // =========================
  // Open new
  // =========================

  const openNew = () => {
    resetForm();
    setShowModal(true);
  };

  // =========================
  // Close modal
  // =========================

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  // =========================
  // Edit
  // =========================

  const handleEdit = (banner: PromoBanner) => {
    setEditing(banner);

    setForm({
      badge: banner.badge || "",
      title: banner.title || "",
      description: banner.description || "",
      image: banner.image || "",
      buttonText: banner.buttonText || "",
      link: banner.link || "",
      sortOrder: banner.sortOrder || 0,
      isActive: banner.isActive,
    });

    setShowModal(true);
  };

  // =========================
  // Upload image
  // =========================

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    try {
      setUploading(true);

      const formData = new FormData();

      formData.append("file", file);

      const result = await api.upload<{ url: string }>(
        "/upload",
        formData
      );

      setForm((prev) => ({
        ...prev,
        image: result.url,
      }));
    } catch (error: any) {
      console.error(error);

      alert(error?.message || "خطا در آپلود تصویر");
    } finally {
      setUploading(false);

      e.target.value = "";
    }
  };

  // =========================
  // Save
  // =========================

  const handleSave = async () => {
    if (!form.title.trim()) {
      alert("لطفاً عنوان بنر را وارد کنید");
      return;
    }

    try {
      setSaving(true);

      if (editing) {
        await api.put(`/promo-banners/${editing.id}`, form);
      } else {
        await api.post("/promo-banners", form);
      }

      await loadBanners();

      closeModal();
    } catch (error: any) {
      console.error(error);

      alert(error?.message || "خطا در ذخیره بنر");
    } finally {
      setSaving(false);
    }
  };

  // =========================
  // Delete
  // =========================

  const handleDelete = async (id: number) => {
    if (!confirm("این بنر حذف شود؟")) {
      return;
    }

    try {
      await api.delete(`/promo-banners/${id}`);

      await loadBanners();

      if (editing?.id === id) {
        closeModal();
      }
    } catch (error: any) {
      console.error(error);

      alert(error?.message || "خطا در حذف بنر");
    }
  };

  // =========================
  // Render
  // =========================

  return (
    <div className="animate-fade-in max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1
            className="text-xl sm:text-2xl font-bold"
            style={{ color: "var(--v-text)" }}
          >
            بنرهای تبلیغاتی
          </h1>

          <p
            className="text-xs sm:text-sm mt-1"
            style={{ color: "var(--v-text-secondary)" }}
          >
            مدیریت بنرهای نمایشی صفحه اصلی
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="v-btn v-btn-primary self-start sm:self-auto"
        >
          <Icon icon="tabler:plus" className="w-4 h-4" />
          افزودن بنر
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : banners.length === 0 ? (
        <div className="v-card p-10 text-center">
          <Icon
            icon="tabler:photo-off"
            className="w-11 h-11 mx-auto mb-3"
            style={{ color: "var(--v-text-disabled)" }}
          />

          <p
            className="text-sm"
            style={{ color: "var(--v-text-secondary)" }}
          >
            هنوز هیچ بنری ساخته نشده است.
          </p>

          <button
            type="button"
            onClick={openNew}
            className="v-btn v-btn-primary mt-4"
          >
            <Icon icon="tabler:plus" className="w-4 h-4" />
            افزودن اولین بنر
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="v-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              {/* Banner Image */}
              <div className="h-44 relative overflow-hidden">
                {banner.image ? (
                  <img
                    src={mediaUrl(banner.image)}
                    alt={banner.title || "بنر"}
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background: "var(--v-bg)",
                    }}
                  >
                    <Icon
                      icon="tabler:photo-off"
                      className="w-10 h-10"
                      style={{
                        color: "var(--v-text-disabled)",
                      }}
                    />
                  </div>
                )}

                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,.45), transparent 55%)",
                  }}
                />

                {/* Status */}
                <span
                  className={`absolute top-3 right-3 z-10 v-badge ${
                    banner.isActive
                      ? "v-badge-success"
                      : "v-badge-secondary"
                  }`}
                >
                  {banner.isActive ? "فعال" : "غیرفعال"}
                </span>

                {/* Sort */}
                <span
                  className="absolute bottom-3 left-3 z-10 flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] bg-black/50 text-white"
                >
                  <Icon
                    icon="tabler:list-numbers"
                    className="w-3 h-3"
                  />
                  {banner.sortOrder}
                </span>
              </div>

              {/* Card Content */}
              <div className="p-4">
                {banner.badge && (
                  <span
                    className="inline-block text-[10px] px-2 py-1 rounded-full mb-2"
                    style={{
                      background: "var(--v-bg)",
                      color: "var(--v-text-secondary)",
                    }}
                  >
                    {banner.badge}
                  </span>
                )}

                <h3
                  className="font-bold text-sm truncate"
                  style={{
                    color: "var(--v-text)",
                  }}
                >
                  {banner.title || "بدون عنوان"}
                </h3>

                {banner.description && (
                  <p
                    className="text-[11px] mt-1.5 line-clamp-2"
                    style={{
                      color: "var(--v-text-secondary)",
                    }}
                  >
                    {banner.description}
                  </p>
                )}

                {/* Meta */}
                <div
                  className="flex items-center gap-3 text-[11px] mt-3 mb-3"
                  style={{
                    color: "var(--v-text-secondary)",
                  }}
                >
                  {banner.buttonText && (
                    <span className="flex items-center gap-1 min-w-0">
                      <Icon
                        icon="tabler:click"
                        className="w-3 h-3 shrink-0"
                      />

                      <span className="truncate">
                        {banner.buttonText}
                      </span>
                    </span>
                  )}

                  {banner.link && (
                    <span className="flex items-center gap-1 min-w-0">
                      <Icon
                        icon="tabler:link"
                        className="w-3 h-3 shrink-0"
                      />

                      <span
                        className="truncate"
                        dir="ltr"
                      >
                        {banner.link.length > 20
                          ? banner.link.slice(0, 20) + "..."
                          : banner.link}
                      </span>
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEdit(banner)}
                    className="v-btn v-btn-secondary v-btn-sm flex-1"
                  >
                    <Icon
                      icon="tabler:edit"
                      className="w-3.5 h-3.5"
                    />
                    ویرایش
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(banner.id)}
                    className="v-btn v-btn-sm w-10.5 px-0"
                    style={{
                      color: "var(--v-error)",
                    }}
                    title="حذف"
                  >
                    <Icon
                      icon="tabler:trash"
                      className="w-3.5 h-3.5"
                    />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={closeModal}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div
              className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
              style={{
                background: "var(--v-card)",
                border: "1px solid var(--v-border)",
                maxHeight: "92vh",
              }}
            >
              {/* Modal Header */}
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{
                  borderBottom: "1px solid var(--v-border)",
                }}
              >
                <div>
                  <h3
                    className="text-lg font-bold"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    {editing
                      ? "ویرایش بنر"
                      : "افزودن بنر جدید"}
                  </h3>

                  <p
                    className="text-[11px] mt-0.5"
                    style={{
                      color: "var(--v-text-secondary)",
                    }}
                  >
                    تنظیمات بنر نمایشی صفحه اصلی
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="v-btn v-btn-sm w-9 h-9 p-0"
                  style={{
                    color: "var(--v-text-secondary)",
                  }}
                >
                  <Icon
                    icon="tabler:x"
                    className="w-4 h-4"
                  />
                </button>
              </div>

              {/* Modal Content */}
              <div
                className="p-5 space-y-4 overflow-y-auto"
                style={{
                  maxHeight: "calc(92vh - 135px)",
                }}
              >
                {/* Image */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className="text-xs font-medium"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      تصویر بنر
                    </label>

                    <span
                      className="text-[11px]"
                      style={{
                        color: "var(--v-text-secondary)",
                      }}
                    >
                      JPG، PNG، WEBP
                    </span>
                  </div>

                  <div
                    className="rounded-xl border-2 border-dashed p-2.5"
                    style={{
                      borderColor: "var(--v-border)",
                      background: "var(--v-bg)",
                    }}
                  >
                    {form.image ? (
                      <div className="space-y-2.5">
                        <div className="relative overflow-hidden rounded-lg">
                          <img
                            src={mediaUrl(form.image)}
                            alt="پیش‌نمایش بنر"
                            className="w-full h-40 object-cover"
                          />

                          {uploading && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin" />
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <label className="v-btn v-btn-secondary v-btn-sm flex-1 cursor-pointer">
                            <Icon
                              icon="tabler:refresh"
                              className="w-3.5 h-3.5"
                            />

                            {uploading
                              ? "در حال آپلود..."
                              : "تعویض تصویر"}

                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageUpload}
                              disabled={uploading}
                            />
                          </label>

                          <button
                            type="button"
                            className="v-btn v-btn-sm"
                            style={{
                              color: "var(--v-error)",
                            }}
                            onClick={() => {
                              setForm((prev) => ({
                                ...prev,
                                image: "",
                              }));
                            }}
                          >
                            <Icon
                              icon="tabler:trash"
                              className="w-3.5 h-3.5"
                            />
                            حذف
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="cursor-pointer block py-7 text-center">
                        <Icon
                          icon="tabler:cloud-upload"
                          className="w-8 h-8 mx-auto mb-1.5"
                          style={{
                            color: "var(--v-primary)",
                          }}
                        />

                        <p
                          className="text-xs font-medium"
                          style={{
                            color: "var(--v-text)",
                          }}
                        >
                          برای انتخاب تصویر کلیک کنید
                        </p>

                        <p
                          className="text-[10px] mt-1"
                          style={{
                            color: "var(--v-text-secondary)",
                          }}
                        >
                          JPG، PNG، WEBP — حداکثر ۵۰ مگابایت
                        </p>

                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                          disabled={uploading}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Badge + Title */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      برچسب
                    </label>

                    <input
                      className="v-input"
                      value={form.badge}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          badge: e.target.value,
                        })
                      }
                      placeholder="مثلاً پیشنهاد ویژه"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      عنوان *
                    </label>

                    <input
                      className="v-input"
                      value={form.title}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          title: e.target.value,
                        })
                      }
                      placeholder="خرید هوشمندانه"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    توضیحات
                  </label>

                  <textarea
                    className="v-input min-h-[90px] resize-none"
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                    placeholder="بهترین محصولات با قیمت مناسب"
                  />
                </div>

                {/* Button Text */}
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    متن دکمه
                  </label>

                  <input
                    className="v-input"
                    value={form.buttonText}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        buttonText: e.target.value,
                      })
                    }
                    placeholder="مشاهده محصولات"
                  />
                </div>

                {/* Link */}
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    لینک
                  </label>

                  <input
                    className="v-input"
                    value={form.link}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        link: e.target.value,
                      })
                    }
                    placeholder="/products"
                    dir="ltr"
                  />
                </div>

                {/* Sort + Active */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      ترتیب نمایش
                    </label>

                    <input
                      type="number"
                      className="v-input"
                      value={form.sortOrder}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sortOrder: Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="flex items-end">
                    <label
                      className="flex items-center justify-between gap-2 cursor-pointer rounded-lg px-3 py-2.5 w-full"
                      style={{
                        background: "var(--v-bg)",
                        border:
                          "1px solid var(--v-border)",
                      }}
                    >
                      <span
                        className="text-xs font-medium"
                        style={{
                          color: "var(--v-text)",
                        }}
                      >
                        بنر فعال باشد
                      </span>

                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded"
                        checked={form.isActive}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            isActive: e.target.checked,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div
                className="flex gap-2 px-5 py-3"
                style={{
                  borderTop:
                    "1px solid var(--v-border)",
                  background: "var(--v-card)",
                }}
              >
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || uploading}
                  className="v-btn v-btn-primary flex-1 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      در حال ذخیره...
                    </>
                  ) : (
                    <>
                      <Icon
                        icon={
                          editing
                            ? "tabler:check"
                            : "tabler:plus"
                        }
                        className="w-4 h-4"
                      />

                      {editing
                        ? "ذخیره تغییرات"
                        : "ایجاد بنر"}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="v-btn v-btn-secondary"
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