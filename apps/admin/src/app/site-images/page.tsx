"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

import { api, API_URL } from "@/lib/api";

interface SiteImage {
  id: number;
  image: string;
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

export default function SiteImagesPage() {
  const [images, setImages] = useState<SiteImage[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<SiteImage | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    image: "",
    link: "",
    sortOrder: 0,
    isActive: true,
  });

  // =========================
  // Load images
  // =========================

  const loadImages = async () => {
    try {
      setLoading(true);

      const data = await api.get<SiteImage[]>("/site-images");

      setImages(data);
    } catch (error) {
      console.error(error);
      alert("خطا در دریافت تصاویر");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImages();
  }, []);

  // =========================
  // Reset form
  // =========================

  const resetForm = () => {
    setEditing(null);

    setForm({
      image: "",
      link: "",
      sortOrder: 0,
      isActive: true,
    });
  };

  // =========================
  // Open new modal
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

  const handleEdit = (item: SiteImage) => {
    setEditing(item);

    setForm({
      image: item.image || "",
      link: item.link || "",
      sortOrder: item.sortOrder || 0,
      isActive: item.isActive,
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

      // اجازه آپلود دوباره همان فایل
      e.target.value = "";
    }
  };

  // =========================
  // Save
  // =========================

  const handleSave = async () => {
    if (!form.image) {
      alert("لطفاً تصویر را انتخاب کنید");
      return;
    }

    try {
      setSaving(true);

      if (editing) {
        await api.put(`/site-images/${editing.id}`, form);
      } else {
        await api.post("/site-images", form);
      }

      await loadImages();

      closeModal();
    } catch (error: any) {
      console.error(error);

      alert(error?.message || "خطا در ذخیره تصویر");
    } finally {
      setSaving(false);
    }
  };

  // =========================
  // Delete
  // =========================

  const handleDelete = async (id: number) => {
    if (!confirm("این تصویر حذف شود؟")) {
      return;
    }

    try {
      await api.delete(`/site-images/${id}`);

      await loadImages();

      if (editing?.id === id) {
        closeModal();
      }
    } catch (error: any) {
      console.error(error);

      alert(error?.message || "خطا در حذف تصویر");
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
            تصاویر سایت
          </h1>

          <p
            className="text-xs sm:text-sm mt-1"
            style={{ color: "var(--v-text-secondary)" }}
          >
            مدیریت تصاویر نمایشی صفحه اصلی
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="v-btn v-btn-primary self-start sm:self-auto"
        >
          <Icon icon="tabler:plus" className="w-4 h-4" />
          افزودن تصویر
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : images.length === 0 ? (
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
            هنوز هیچ تصویری ساخته نشده است.
          </p>

          <button
            type="button"
            onClick={openNew}
            className="v-btn v-btn-primary mt-4"
          >
            <Icon icon="tabler:plus" className="w-4 h-4" />
            افزودن اولین تصویر
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {images.map((item) => (
            <div
              key={item.id}
              className="v-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              {/* Image Preview */}
              <div className="h-36 relative overflow-hidden flex items-end p-3">
                {item.image ? (
                  <img
                    src={mediaUrl(item.image)}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover opacity-90"
                    loading="lazy"
                  />
                ) : null}

                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,.35), transparent)",
                  }}
                />

                {item.image && (
                  <div className="relative z-10 rounded-lg overflow-hidden border border-white/40 shadow-md">
                    <img
                      src={mediaUrl(item.image)}
                      alt=""
                      className="h-14 w-24 object-cover"
                    />
                  </div>
                )}

                <span
                  className={`absolute top-3 right-3 z-10 v-badge ${
                    item.isActive
                      ? "v-badge-success"
                      : "v-badge-secondary"
                  }`}
                >
                  {item.isActive ? "فعال" : "غیرفعال"}
                </span>
              </div>

              {/* Card Content */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3
                    className="font-bold text-sm truncate"
                    style={{ color: "var(--v-text)" }}
                  >
                    تصویر سایت
                  </h3>
                </div>

                <div
                  className="flex items-center gap-3 text-[11px] mb-3"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {item.link && (
                    <span className="flex items-center gap-1 min-w-0">
                      <Icon
                        icon="tabler:link"
                        className="w-3 h-3 shrink-0"
                      />

                      <span className="truncate" dir="ltr">
                        {item.link.length > 24
                          ? item.link.slice(0, 24) + "..."
                          : item.link}
                      </span>
                    </span>
                  )}

                  <span className="flex items-center gap-1 shrink-0">
                    <Icon
                      icon="tabler:list-numbers"
                      className="w-3 h-3"
                    />

                    {item.sortOrder}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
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
                    onClick={() => handleDelete(item.id)}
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
                      ? "ویرایش تصویر"
                      : "افزودن تصویر جدید"}
                  </h3>

                  <p
                    className="text-[11px] mt-0.5"
                    style={{
                      color: "var(--v-text-secondary)",
                    }}
                  >
                    تنظیمات نمایش تصویر صفحه اصلی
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
                      تصویر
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
                            alt="پیش‌نمایش تصویر"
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
                        تصویر فعال باشد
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
                        : "ایجاد تصویر"}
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