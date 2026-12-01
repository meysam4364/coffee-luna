"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api, API_URL } from "@/lib/api";

interface Story {
  id: number;
  title: string;
  subtitle: string | null;
  image: string | null;
  videoUrl: string | null;
  link: string | null;
  bgColor: string;
  sortOrder: number;
  isActive: boolean;
}

const emptyForm = {
  title: "",
  subtitle: "",
  image: "",
  videoUrl: "",
  link: "",
  bgColor: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  sortOrder: 0,
  isActive: true,
};

const mediaUrl = (url: string | null) => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  const baseUrl = API_URL.replace(/\/api\/v1\/?$/, "");

  return `${baseUrl}${url}`;
};

export default function StoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Story | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [uploadingImage, setUploadingImage] = useState(false);
const [uploadingVideo, setUploadingVideo] = useState(false);
const [imagePreview, setImagePreview] = useState("");

  const fetchStories = () => {
    setLoading(true);
    api
      .get<Story[]>("/stories")
      .then(setStories)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStories();
  }, []);

const openNew = () => {
  setEditing(null);
  setForm(emptyForm);
  setImagePreview("");
  setShowModal(true);
};

 const openEdit = (story: Story) => {
  setEditing(story);

  setForm({
    title: story.title,
    subtitle: story.subtitle || "",
    image: story.image || "",
    videoUrl: story.videoUrl || "",
    link: story.link || "",
    bgColor: story.bgColor,
    sortOrder: story.sortOrder,
    isActive: story.isActive,
  });

  setImagePreview(mediaUrl(story.image));

  setShowModal(true);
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

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    const formData = new FormData();
    formData.append("file", file);

    const uploaded = await api.upload<{
      url: string;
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
    e.target.value = "";
  }
};

const handleVideoUpload = async (
  e: React.ChangeEvent<HTMLInputElement>,
) => {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("video/")) {
    alert("لطفاً یک فایل ویدیویی انتخاب کنید.");
    return;
  }

  if (file.size > 100 * 1024 * 1024) {
    alert("حجم ویدیو نباید بیشتر از ۱۰۰ مگابایت باشد.");
    return;
  }

  try {
    setUploadingVideo(true);

    const formData = new FormData();
    formData.append("file", file);

    const uploaded = await api.upload<{
      url: string;
    }>("/upload?sourceType=admin", formData);

    setForm((prev) => ({
      ...prev,
      videoUrl: uploaded.url,
    }));
  } catch (err: any) {
    alert(err.message || "آپلود ویدیو ناموفق بود.");
  } finally {
    setUploadingVideo(false);
    e.target.value = "";
  }
};

  const handleSave = async () => {
    if (!form.title.trim()) return;
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder) };
      if (editing) {
        await api.put(`/stories/${editing.id}`, payload);
      } else {
        await api.post("/stories", payload);
      }
      setShowModal(false);
      fetchStories();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggle = async (story: Story) => {
    try {
      await api.put(`/stories/${story.id}`, { isActive: !story.isActive });
      fetchStories();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این استوری اطمینان دارید؟")) return;
    try {
      await api.delete(`/stories/${id}`);
      fetchStories();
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
          مدیریت استوری‌ها
        </h1>
        <p
          className="text-xs sm:text-sm mt-1"
          style={{ color: "var(--v-text-secondary)" }}
        >
          استوری‌های اینستاگرامی فروشگاه
        </p>
      </div>

      <button onClick={openNew} className="v-btn v-btn-primary self-start sm:self-auto">
        <Icon icon="tabler:plus" className="w-4 h-4" />
        افزودن استوری
      </button>
    </div>

    {loading ? (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    ) : stories.length === 0 ? (
      <div className="v-card p-10 text-center">
        <Icon
          icon="tabler:photo-off"
          className="w-11 h-11 mx-auto mb-3"
          style={{ color: "var(--v-text-disabled)" }}
        />
        <p style={{ color: "var(--v-text-secondary)" }}>
          هنوز هیچ استوری‌ای ساخته نشده است.
        </p>
      </div>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {stories.map((story) => (
          <div
            key={story.id}
            className="v-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          >
            {/* Story Preview */}
            <div
              className="h-44 relative flex items-center justify-center overflow-hidden"
              style={{ background: story.bgColor }}
            >
              {story.image ? (
                <img
                  src={mediaUrl(story.image)}
                  alt={story.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : story.videoUrl ? (
                <div className="w-12 h-12 rounded-full bg-black/20 backdrop-blur-sm flex items-center justify-center">
                  <Icon
                    icon="tabler:player-play"
                    className="w-6 h-6 text-white"
                  />
                </div>
              ) : (
                <Icon
                  icon="tabler:photo"
                  className="w-10 h-10"
                  style={{ color: "rgba(255,255,255,0.6)" }}
                />
              )}

              {!story.isActive && (
                <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                  <span className="text-white text-xs font-bold bg-black/60 px-3 py-1.5 rounded-full">
                    غیرفعال
                  </span>
                </div>
              )}

              {/* Status */}
              <span
                className={`absolute top-3 right-3 v-badge ${
                  story.isActive
                    ? "v-badge-success"
                    : "v-badge-secondary"
                }`}
              >
                {story.isActive ? "فعال" : "غیرفعال"}
              </span>
            </div>

            {/* Card Content */}
            <div className="p-4">
              <div className="mb-3">
                <h3
                  className="font-bold text-sm truncate"
                  style={{ color: "var(--v-text)" }}
                >
                  {story.title}
                </h3>

                {story.subtitle && (
                  <p
                    className="text-xs mt-1 truncate"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    {story.subtitle}
                  </p>
                )}
              </div>

              <div
                className="flex items-center justify-between text-xs mb-3 px-2.5 py-2 rounded-lg"
                style={{
                  background: "var(--v-bg)",
                  color: "var(--v-text-secondary)",
                }}
              >
                <span>ترتیب نمایش</span>
                <strong style={{ color: "var(--v-text)" }}>
                  {story.sortOrder}
                </strong>
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => openEdit(story)}
                  className="v-btn v-btn-secondary v-btn-sm flex-1"
                >
                  <Icon icon="tabler:edit" className="w-3.5 h-3.5" />
                  ویرایش
                </button>

                <button
                  onClick={() => handleToggle(story)}
                  className="v-btn v-btn-sm w-9 px-0"
                  style={{
                    color: story.isActive
                      ? "var(--v-warning)"
                      : "var(--v-primary)",
                  }}
                  title={story.isActive ? "غیرفعال کردن" : "فعال کردن"}
                >
                  <Icon
                    icon={
                      story.isActive
                        ? "tabler:eye-off"
                        : "tabler:eye"
                    }
                    className="w-3.5 h-3.5"
                  />
                </button>

                <button
                  onClick={() => handleDelete(story.id)}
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
    {showModal && (
      <>
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          onClick={() => setShowModal(false)}
        />

        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div
            className="w-full max-w-xl rounded-2xl max-h-[92vh] overflow-hidden shadow-2xl"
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
                  {editing ? "ویرایش استوری" : "افزودن استوری"}
                </h3>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  اطلاعات استوری را وارد کنید
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="v-btn v-btn-sm w-9 h-9 p-0"
                style={{ color: "var(--v-text-secondary)" }}
              >
                <Icon icon="tabler:x" className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto max-h-[calc(92vh-145px)]">
              <div className="space-y-4">
                {/* Title + Subtitle */}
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
                      onChange={(e) =>
                        setForm({
                          ...form,
                          title: e.target.value,
                        })
                      }
                      placeholder="عنوان استوری"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: "var(--v-text)" }}
                    >
                      زیرعنوان
                    </label>

                    <input
                      className="v-input"
                      value={form.subtitle}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          subtitle: e.target.value,
                        })
                      }
                      placeholder="اختیاری"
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
                      تصویر استوری
                    </label>

                    <span
                      className="text-[11px]"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      پیشنهاد: ۱۰۸۰×۱۹۲۰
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
                      <div className="flex items-center gap-3">
                        <div className="relative overflow-hidden rounded-lg w-20 h-28 shrink-0">
                          <img
                            src={imagePreview}
                            alt={form.title || "پیش‌نمایش استوری"}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p
                            className="text-sm font-medium mb-2"
                            style={{ color: "var(--v-text)" }}
                          >
                            تصویر انتخاب شده
                          </p>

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
                                onChange={handleImageUpload}
                                disabled={uploadingImage}
                              />
                            </label>

                            <button
                              type="button"
                              className="v-btn v-btn-sm px-3"
                              style={{ color: "var(--v-error)" }}
                              onClick={() => {
                                setForm((prev) => ({
                                  ...prev,
                                  image: "",
                                }));
                                setImagePreview("");
                              }}
                              disabled={uploadingImage}
                            >
                              <Icon
                                icon="tabler:trash"
                                className="w-4 h-4"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <label className="cursor-pointer block py-5 text-center">
                        <Icon
                          icon="tabler:cloud-upload"
                          className="w-8 h-8 mx-auto mb-2"
                          style={{ color: "var(--v-primary)" }}
                        />

                        <p
                          className="text-sm font-medium"
                          style={{ color: "var(--v-text)" }}
                        >
                          {uploadingImage
                            ? "در حال آپلود تصویر..."
                            : "برای انتخاب تصویر کلیک کنید"}
                        </p>

                        <p
                          className="text-[11px] mt-1"
                          style={{ color: "var(--v-text-secondary)" }}
                        >
                          JPG، PNG، WEBP — حداکثر ۵۰ مگابایت
                        </p>

                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Video */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className="text-xs font-medium"
                      style={{ color: "var(--v-text)" }}
                    >
                      ویدیو
                    </label>

                    <span
                      className="text-[11px]"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      اختیاری
                    </span>
                  </div>

                  {form.videoUrl ? (
                    <div
                      className="rounded-xl p-3"
                      style={{
                        background: "var(--v-bg)",
                        border: "1px solid var(--v-border)",
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: "var(--v-card)" }}
                        >
                          <Icon
                            icon="tabler:video"
                            className="w-4 h-4"
                            style={{ color: "var(--v-primary)" }}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p
                            className="text-xs font-medium"
                            style={{ color: "var(--v-text)" }}
                          >
                            ویدیو آپلود شده
                          </p>

                          <p
                            className="text-[11px] truncate mt-0.5"
                            style={{
                              color: "var(--v-text-secondary)",
                            }}
                          >
                            {form.videoUrl}
                          </p>
                        </div>

                        <label className="v-btn v-btn-secondary v-btn-sm cursor-pointer">
                          <Icon
                            icon="tabler:refresh"
                            className="w-3.5 h-3.5"
                          />

                          تعویض

                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={handleVideoUpload}
                            disabled={uploadingVideo}
                          />
                        </label>

                        <button
                          type="button"
                          className="v-btn v-btn-sm w-8 px-0"
                          style={{ color: "var(--v-error)" }}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              videoUrl: "",
                            }))
                          }
                          disabled={uploadingVideo}
                        >
                          <Icon
                            icon="tabler:trash"
                            className="w-4 h-4"
                          />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      className="cursor-pointer block rounded-xl border-2 border-dashed py-5 text-center"
                      style={{
                        borderColor: "var(--v-border)",
                        background: "var(--v-bg)",
                      }}
                    >
                      <Icon
                        icon="tabler:video-plus"
                        className="w-8 h-8 mx-auto mb-2"
                        style={{ color: "var(--v-primary)" }}
                      />

                      <p
                        className="text-sm font-medium"
                        style={{ color: "var(--v-text)" }}
                      >
                        {uploadingVideo
                          ? "در حال آپلود ویدیو..."
                          : "برای انتخاب ویدیو کلیک کنید"}
                      </p>

                      <p
                        className="text-[11px] mt-1"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        MP4، WEBM — حداکثر ۱۰۰ مگابایت
                      </p>

                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={handleVideoUpload}
                        disabled={uploadingVideo}
                      />
                    </label>
                  )}
                </div>

                {/* Link */}
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: "var(--v-text)" }}
                  >
                    لینک
                    <span
                      className="font-normal mr-1"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      (اختیاری)
                    </span>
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
                    placeholder="https://..."
                  />
                </div>

                {/* Background */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      className="text-xs font-medium"
                      style={{ color: "var(--v-text)" }}
                    >
                      پس‌زمینه Story
                    </label>

                    <div
                      className="w-12 h-6 rounded-md border"
                      style={{
                        background:
                          form.bgColor ||
                          "linear-gradient(135deg, #ef4056, #8b5cf6)",
                        borderColor: "var(--v-border)",
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {[
                      {
                        name: "غروب",
                        value:
                          "linear-gradient(135deg, #ef4056, #8b5cf6)",
                      },
                      {
                        name: "اقیانوس",
                        value:
                          "linear-gradient(135deg, #06b6d4, #2563eb)",
                      },
                      {
                        name: "شفق",
                        value:
                          "linear-gradient(135deg, #f43f5e, #f97316)",
                      },
                      {
                        name: "رویایی",
                        value:
                          "linear-gradient(135deg, #8b5cf6, #ec4899)",
                      },
                      {
                        name: "جنگل",
                        value:
                          "linear-gradient(135deg, #10b981, #0f766e)",
                      },
                      {
                        name: "آسمان",
                        value:
                          "linear-gradient(135deg, #38bdf8, #6366f1)",
                      },
                      {
                        name: "طلایی",
                        value:
                          "linear-gradient(135deg, #f59e0b, #ef4444)",
                      },
                      {
                        name: "شب",
                        value:
                          "linear-gradient(135deg, #111827, #4c1d95)",
                      },
                    ].map((gradient) => (
                      <button
                        key={gradient.name}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            bgColor: gradient.value,
                          })
                        }
                        className="relative h-9 rounded-lg overflow-hidden border-2 transition-all hover:scale-[1.03]"
                        style={{
                          background: gradient.value,
                          borderColor:
                            form.bgColor === gradient.value
                              ? "white"
                              : "transparent",
                        }}
                        title={gradient.name}
                      >
                        <span className="absolute inset-0 flex items-center justify-center text-white text-[10px] font-medium bg-black/15">
                          {gradient.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  <input
                    className="v-input text-xs"
                    value={form.bgColor}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        bgColor: e.target.value,
                      })
                    }
                    placeholder="linear-gradient(135deg, #ef4056, #8b5cf6)"
                  />
                </div>

                {/* Order + Active */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: "var(--v-text)" }}
                    >
                      ترتیب
                    </label>

                    <input
                      className="v-input"
                      type="number"
                      value={form.sortOrder}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sortOrder: Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div
                    className="flex items-center rounded-xl px-3 mt-0 sm:mt-6"
                    style={{
                      background: "var(--v-bg)",
                      border: "1px solid var(--v-border)",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          isActive: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded"
                      style={{ accentColor: "var(--v-primary)" }}
                    />

                    <label
                      htmlFor="isActive"
                      className="text-sm font-medium mr-2 cursor-pointer"
                      style={{ color: "var(--v-text)" }}
                    >
                      استوری فعال باشد
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              className="px-5 py-3 border-t flex gap-2"
              style={{ borderColor: "var(--v-border)" }}
            >
              <button
                onClick={handleSave}
                className="v-btn v-btn-primary flex-1"
              >
                {editing ? "ذخیره تغییرات" : "ایجاد"}
              </button>

              <button
                onClick={() => setShowModal(false)}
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
