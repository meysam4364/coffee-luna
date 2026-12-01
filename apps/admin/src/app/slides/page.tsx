"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api, MEDIA_URL } from "@/lib/api";

interface SiteSlide {
  id: number;

  title: string;
  description: string | null;

  bgColor: string;
  image: string | null;

  showTitle: boolean;
  showDescription: boolean;
  showButton: boolean;

  buttonText: string | null;
  link: string | null;

  contentPosition: "LEFT" | "CENTER" | "RIGHT";

  sortOrder: number;
  isActive: boolean;
}

const defaultForm = {
  title: "",
  description: "",
  bgColor: "from-[#ef4056] to-[#d8364a]",

  image: "",

  showTitle: true,
  showDescription: true,
  showButton: true,

  buttonText: "مشاهده محصولات",
  link: "",

  contentPosition: "RIGHT" as "LEFT" | "CENTER" | "RIGHT",

  sortOrder: "0",
  isActive: true,
};

export default function SlidesPage() {
  const [slides, setSlides] = useState<SiteSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(defaultForm);
const [uploadingImage, setUploadingImage] = useState(false);
const [imagePreview, setImagePreview] = useState("");
  const fetchSlides = () => {
    setLoading(true);
    api
      .get<SiteSlide[]>("/slides")
      .then(setSlides)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSlides();
  }, []);

  const resetForm = () => {
    setForm(defaultForm);
    setEditingId(null);
    setShowModal(false);
  };

 const openNew = () => {
  setForm(defaultForm);
  setImagePreview("");
  setEditingId(null);
  setShowModal(true);
};
const handleEdit = (slide: SiteSlide) => {
  setForm({
    title: slide.title,
    description: slide.description || "",
    bgColor: slide.bgColor,

    image: slide.image || "",

    showTitle: slide.showTitle,
    showDescription: slide.showDescription,
    showButton: slide.showButton,

    buttonText: slide.buttonText || "مشاهده محصولات",
    link: slide.link || "",

    contentPosition: slide.contentPosition,

    sortOrder: String(slide.sortOrder),
    isActive: slide.isActive,
  });

  setImagePreview(mediaUrl(slide.image));

  setEditingId(slide.id);
  setShowModal(true);
};

const mediaUrl = (url: string | null) => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${MEDIA_URL}${url}`;
};

  const handleImageUpload = async (
  e: React.ChangeEvent<HTMLInputElement>,
) => {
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

    // پیش‌نمایش فوری
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    const formData = new FormData();
    formData.append("file", file);

    const uploaded = await api.upload<{
      url: string;
      mediumUrl?: string | null;
      largeUrl?: string | null;
    }>("/upload?sourceType=admin", formData);

    setForm((prev) => ({
      ...prev,
      image: uploaded.url,
    }));
  } catch (err: any) {
    alert(err.message || "آپلود تصویر ناموفق بود.");
    setImagePreview("");
  } finally {
    setUploadingImage(false);

    // اجازه انتخاب دوباره همان فایل
    e.target.value = "";
  }
};

const handleSubmit = async () => {
  if (!form.title.trim() && form.showTitle) return;

  try {
    const payload = {
      title: form.title,
      description: form.description || undefined,

      bgColor: form.bgColor,
      image: form.image || undefined,

      showTitle: form.showTitle,
      showDescription: form.showDescription,
      showButton: form.showButton,

      buttonText: form.showButton
        ? form.buttonText || undefined
        : undefined,

      link: form.showButton ? form.link || undefined : undefined,

      contentPosition: form.contentPosition,

      sortOrder: parseInt(form.sortOrder) || 0,
      isActive: form.isActive,
    };

    if (editingId) {
      await api.put(`/slides/${editingId}`, payload);
    } else {
      await api.post("/slides", payload);
    }

    resetForm();
    fetchSlides();
  } catch (err: any) {
    alert(err.message);
  }
};

  const handleToggle = async (id: number, isActive: boolean) => {
    try {
      await api.put(`/slides/${id}`, { isActive: !isActive });
      fetchSlides();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این بنر اطمینان دارید؟")) return;
    try {
      await api.delete(`/slides/${id}`);
      fetchSlides();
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
          مدیریت بنرها
        </h1>

        <p
          className="text-xs sm:text-sm mt-1"
          style={{ color: "var(--v-text-secondary)" }}
        >
          اسلایدهای صفحه اصلی
        </p>
      </div>

      <button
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
    ) : slides.length === 0 ? (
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
      </div>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {slides.map((slide) => (
          <div
            key={slide.id}
            className="v-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          >
            {/* Banner Preview */}
            <div
              className="h-36 relative overflow-hidden flex items-end p-3"
              style={{
                backgroundImage: `linear-gradient(to left, ${slide.bgColor})`,
              }}
            >
              {slide.image ? (
                <img
                  src={mediaUrl(slide.image)}
                  alt={slide.title}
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

              {slide.image && (
                <div className="relative z-10 rounded-lg overflow-hidden border border-white/40 shadow-md">
                  <img
                    src={mediaUrl(slide.image)}
                    alt={slide.title}
                    className="h-14 w-24 object-cover"
                  />
                </div>
              )}

              <span
                className={`absolute top-3 right-3 z-10 v-badge ${
                  slide.isActive
                    ? "v-badge-success"
                    : "v-badge-secondary"
                }`}
              >
                {slide.isActive ? "فعال" : "غیرفعال"}
              </span>
            </div>

            {/* Card Content */}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3
                  className="font-bold text-sm truncate"
                  style={{ color: "var(--v-text)" }}
                >
                  {slide.title}
                </h3>
              </div>

              {slide.description && (
                <p
                  className="text-xs mb-2 line-clamp-2 leading-5"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {slide.description}
                </p>
              )}

              <div
                className="flex items-center gap-3 text-[11px] mb-3"
                style={{ color: "var(--v-text-secondary)" }}
              >
                {slide.link && (
                  <span className="flex items-center gap-1 min-w-0">
                    <Icon
                      icon="tabler:link"
                      className="w-3 h-3 shrink-0"
                    />

                    <span className="truncate" dir="ltr">
                      {slide.link.length > 24
                        ? slide.link.slice(0, 24) + "..."
                        : slide.link}
                    </span>
                  </span>
                )}

                <span className="flex items-center gap-1 shrink-0">
                  <Icon
                    icon="tabler:list-numbers"
                    className="w-3 h-3"
                  />
                  {slide.sortOrder}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-1.5">
                <button
                  onClick={() => handleEdit(slide)}
                  className="v-btn v-btn-secondary v-btn-sm flex-1"
                >
                  <Icon
                    icon="tabler:edit"
                    className="w-3.5 h-3.5"
                  />
                  ویرایش
                </button>

                <button
                  onClick={() =>
                    handleToggle(
                      slide.id,
                      slide.isActive
                    )
                  }
                  className="v-btn v-btn-sm w-10.5 px-0"
                  style={{
                    color: slide.isActive
                      ? "var(--v-warning)"
                      : "var(--v-primary)",
                  }}
                  title={
                    slide.isActive
                      ? "غیرفعال کردن"
                      : "فعال کردن"
                  }
                >
                  <Icon
                    icon={
                      slide.isActive
                        ? "tabler:eye-off"
                        : "tabler:eye"
                    }
                    className="w-3.5 h-3.5"
                  />
                </button>

                <button
                  onClick={() =>
                    handleDelete(slide.id)
                  }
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
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          onClick={resetForm}
        />

        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div
            className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: "var(--v-card)",
              border: "1px solid var(--v-border)",
              maxHeight: "92vh",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{
                borderBottom:
                  "1px solid var(--v-border)",
              }}
            >
              <div>
                <h3
                  className="text-lg font-bold"
                  style={{
                    color: "var(--v-text)",
                  }}
                >
                  {editingId
                    ? "ویرایش بنر"
                    : "افزودن بنر جدید"}
                </h3>

                <p
                  className="text-[11px] mt-0.5"
                  style={{
                    color:
                      "var(--v-text-secondary)",
                  }}
                >
                  تنظیمات نمایش بنر صفحه اصلی
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                className="v-btn v-btn-sm w-9 h-9 p-0"
                style={{
                  color:
                    "var(--v-text-secondary)",
                }}
              >
                <Icon
                  icon="tabler:x"
                  className="w-4 h-4"
                />
              </button>
            </div>

            {/* Content */}
            <div
              className="p-5 space-y-4 overflow-y-auto"
              style={{
                maxHeight:
                  "calc(92vh - 135px)",
              }}
            >
              {/* Title + Description */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    عنوان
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
                    placeholder="عنوان بنر"
                  />
                </div>

                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{
                      color: "var(--v-text)",
                    }}
                  >
                    توضیحات
                  </label>

                  <input
                    className="v-input"
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description:
                          e.target.value,
                      })
                    }
                    placeholder="توضیحات اختیاری"
                  />
                </div>
              </div>

              {/* Display Settings */}
              <div
                className="rounded-xl p-3"
                style={{
                  background: "var(--v-bg)",
                  border:
                    "1px solid var(--v-border)",
                }}
              >
                <div
                  className="text-xs font-semibold mb-2.5"
                  style={{
                    color: "var(--v-text)",
                  }}
                >
                  تنظیمات نمایش
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label
                    className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 cursor-pointer"
                    style={{
                      background:
                        "var(--v-card)",
                      border:
                        "1px solid var(--v-border)",
                    }}
                  >
                    <span
                      className="text-[11px]"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      نمایش عنوان
                    </span>

                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5"
                      checked={form.showTitle}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          showTitle:
                            e.target.checked,
                        })
                      }
                    />
                  </label>

                  <label
                    className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 cursor-pointer"
                    style={{
                      background:
                        "var(--v-card)",
                      border:
                        "1px solid var(--v-border)",
                    }}
                  >
                    <span
                      className="text-[11px]"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      نمایش توضیحات
                    </span>

                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5"
                      checked={
                        form.showDescription
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          showDescription:
                            e.target.checked,
                        })
                      }
                    />
                  </label>

                  <label
                    className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 cursor-pointer"
                    style={{
                      background:
                        "var(--v-card)",
                      border:
                        "1px solid var(--v-border)",
                    }}
                  >
                    <span
                      className="text-[11px]"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      نمایش دکمه
                    </span>

                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5"
                      checked={form.showButton}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          showButton:
                            e.target.checked,
                        })
                      }
                    />
                  </label>
                </div>
              </div>

              {/* Button + Position */}
              {form.showButton && (
                <div className="grid sm:grid-cols-2 gap-3">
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
                          buttonText:
                            e.target.value,
                        })
                      }
                      placeholder="مثلاً مشاهده محصولات"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{
                        color: "var(--v-text)",
                      }}
                    >
                      لینک دکمه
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
                </div>
              )}

              {/* Content Position */}
              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{
                    color: "var(--v-text)",
                  }}
                >
                  محل قرارگیری محتوا
                </label>

                <select
                  className="v-input"
                  value={form.contentPosition}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contentPosition:
                        e.target.value as
                          | "LEFT"
                          | "CENTER"
                          | "RIGHT",
                    })
                  }
                >
                  <option value="RIGHT">
                    راست
                  </option>
                  <option value="CENTER">
                    وسط
                  </option>
                  <option value="LEFT">
                    چپ
                  </option>
                </select>
              </div>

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
                      color:
                        "var(--v-text-secondary)",
                    }}
                  >
                    پیشنهاد: ۱۹۲۰×۶۰۰
                  </span>
                </div>

                <div
                  className="rounded-xl border-2 border-dashed p-2.5"
                  style={{
                    borderColor:
                      "var(--v-border)",
                    background:
                      "var(--v-bg)",
                  }}
                >
                  {imagePreview ? (
                    <div className="space-y-2.5">
                      <div className="relative overflow-hidden rounded-lg">
                        <img
                          src={imagePreview}
                          alt="پیش‌نمایش بنر"
                          className="w-full h-28 sm:h-32 object-cover"
                        />
                      </div>

                      <div className="flex gap-2">
                        <label className="v-btn v-btn-secondary v-btn-sm flex-1 cursor-pointer">
                          <Icon
                            icon="tabler:refresh"
                            className="w-3.5 h-3.5"
                          />

                          {uploadingImage
                            ? "در حال آپلود..."
                            : "تعویض تصویر"}

                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={
                              handleImageUpload
                            }
                            disabled={
                              uploadingImage
                            }
                          />
                        </label>

                        <button
                          type="button"
                          className="v-btn v-btn-sm"
                          style={{
                            color:
                              "var(--v-error)",
                          }}
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              image: "",
                            }));
                            setImagePreview("");
                          }}
                          disabled={
                            uploadingImage
                          }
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
                    <label className="cursor-pointer block py-4 text-center">
                      <Icon
                        icon="tabler:cloud-upload"
                        className="w-8 h-8 mx-auto mb-1.5"
                        style={{
                          color:
                            "var(--v-primary)",
                        }}
                      />

                      <p
                        className="text-xs font-medium"
                        style={{
                          color:
                            "var(--v-text)",
                        }}
                      >
                        {uploadingImage
                          ? "در حال آپلود تصویر..."
                          : "برای انتخاب تصویر کلیک کنید"}
                      </p>

                      <p
                        className="text-[10px] mt-1"
                        style={{
                          color:
                            "var(--v-text-secondary)",
                        }}
                      >
                        JPG، PNG، WEBP — حداکثر ۵۰ مگابایت
                      </p>

                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={
                          handleImageUpload
                        }
                        disabled={
                          uploadingImage
                        }
                      />
                    </label>
                  )}
                </div>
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
                        sortOrder:
                          e.target.value,
                      })
                    }
                  />
                </div>

                <div className="flex items-end">
                  <label
                    className="flex items-center justify-between gap-2 cursor-pointer rounded-lg px-3 py-2.5 w-full"
                    style={{
                      background:
                        "var(--v-bg)",
                      border:
                        "1px solid var(--v-border)",
                    }}
                  >
                    <span
                      className="text-xs font-medium"
                      style={{
                        color:
                          "var(--v-text)",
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
                          isActive:
                            e.target.checked,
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
                background:
                  "var(--v-card)",
              }}
            >
              <button
                type="button"
                onClick={handleSubmit}
                className="v-btn v-btn-primary flex-1"
                disabled={uploadingImage}
              >
                <Icon
                  icon={
                    editingId
                      ? "tabler:check"
                      : "tabler:plus"
                  }
                  className="w-4 h-4"
                />

                {editingId
                  ? "ذخیره تغییرات"
                  : "ایجاد بنر"}
              </button>

              <button
                type="button"
                onClick={resetForm}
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
