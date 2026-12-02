
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

type Category = {
  id: string | number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  parentId?: string | number | null;
  parent?: Category | null;
  sortOrder?: number | null;
  isActive?: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  createdAt?: string;
  children?: Category[];
};

type MediaItem = {
  id?: string | number;
  url?: string;
  path?: string;
  filename?: string;
  name?: string;
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  image: string;
  parentId: string;
  sortOrder: number;
  isActive: boolean;
  metaTitle: string;
  metaDescription: string;
};

const emptyForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  parentId: "",
  sortOrder: 0,
  isActive: true,
  metaTitle: "",
  metaDescription: "",
};

const toForm = (category: Category): CategoryForm => ({
  name: category.name ?? "",
  slug: category.slug ?? "",
  description: category.description ?? "",
  image: category.image ?? "",
  parentId: category.parentId != null ? String(category.parentId) : "",
  sortOrder: Number(category.sortOrder ?? 0),
  isActive: category.isActive ?? true,
  metaTitle: category.metaTitle ?? "",
  metaDescription: category.metaDescription ?? "",
});

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "عملیات با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
};

const getMediaPath = (item: MediaItem) =>
  item.url || item.path || "";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [parentFilter, setParentFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [mediaSearch, setMediaSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<any>("/categories/admin/all");
      const data = Array.isArray(response)
        ? response
        : response?.data?.data ??
          response?.data ??
          response?.categories ??
          [];

      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const stats = useMemo(() => {
    const active = categories.filter((item) => item.isActive !== false);
    const roots = categories.filter(
      (item) => item.parentId == null && item.parent == null
    );

    return {
      total: categories.length,
      active: active.length,
      inactive: categories.length - active.length,
      roots: roots.length,
    };
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !term ||
        category.name.toLocaleLowerCase().includes(term) ||
        category.slug.toLocaleLowerCase().includes(term) ||
        (category.description ?? "").toLocaleLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && category.isActive !== false) ||
        (statusFilter === "inactive" && category.isActive === false);

      const matchesParent =
        parentFilter === "all" ||
        (parentFilter === "root" &&
          category.parentId == null &&
          category.parent == null) ||
        String(category.parentId ?? "") === parentFilter;

      return matchesSearch && matchesStatus && matchesParent;
    });
  }, [categories, search, statusFilter, parentFilter]);

  const filteredMedia = useMemo(() => {
    const term = mediaSearch.trim().toLocaleLowerCase();

    return mediaItems.filter((item) => {
      const name = item.filename || item.name || getMediaPath(item);
      return name.toLocaleLowerCase().includes(term);
    });
  }, [mediaItems, mediaSearch]);

  const updateField = <K extends keyof CategoryForm>(
    key: K,
    value: CategoryForm[K]
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const createSlug = (value: string) =>
    value
      .trim()
      .toLocaleLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\p{L}\p{N}\-_]+/gu, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setForm(toForm(category));
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingCategory(null);
    setForm(emptyForm);
  };

  const saveCategory = async () => {
    if (!form.name.trim()) {
      setError("لطفاً نام دسته‌بندی را وارد کنید.");
      return;
    }

    if (!form.slug.trim()) {
      setError("لطفاً آدرس دسته‌بندی را وارد کنید.");
      return;
    }

    if (
      editingCategory &&
      form.parentId === String(editingCategory.id)
    ) {
      setError("یک دسته‌بندی نمی‌تواند والد خودش باشد.");
      return;
    }

    setSaving(true);
    setError("");


const payload = {
  name: form.name.trim(),
  slug: form.slug.trim(),
  description: form.description.trim() || null,
  image: form.image || null,
  parentId: form.parentId ? Number(form.parentId) : null,
  sortOrder: Number(form.sortOrder) || 0,
  metaTitle: form.metaTitle.trim() || null,
  metaDesc: form.metaDescription.trim() || null,
};


    try {
      if (editingCategory) {
        await api.put(
          `/categories/${editingCategory.id}`,
          payload
        );
      } else {
        await api.post("/categories", payload);
      }

      setNotice(
        editingCategory
          ? "دسته‌بندی با موفقیت ویرایش شد."
          : "دسته‌بندی جدید با موفقیت ایجاد شد."
      );

      setModalOpen(false);
      setEditingCategory(null);
      setForm(emptyForm);
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    const confirmed = window.confirm(
      `آیا از حذف دسته‌بندی «${category.name}» مطمئن هستید؟`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await api.delete(`/categories/${category.id}`);
      setNotice("دسته‌بندی با موفقیت حذف شد.");
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };


const toggleStatus = async (category: Category) => {
  setError(
    "تغییر وضعیت فعال/غیرفعال برای دسته‌بندی در API فعلی پشتیبانی نمی‌شود."
  );
};


  const openMediaModal = async () => {
    setMediaModalOpen(true);
    setMediaSearch("");
    setMediaLoading(true);

    try {
      const response = await api.get<any>("/upload?type=image");
      const data = Array.isArray(response)
        ? response
        : response?.data?.data ??
          response?.data ??
          response?.files ??
          [];

      setMediaItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMediaLoading(false);
    }
  };

  const uploadImage = async (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("فقط فایل‌های تصویری مجاز هستند.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await api.upload<{
  data?: {
    data?: {
      url?: string;
      path?: string;
      file?: { url?: string; path?: string };
    };
    url?: string;
    path?: string;
    file?: { url?: string; path?: string };
  };
  url?: string;
  path?: string;
  file?: { url?: string; path?: string };
}>("/upload?sourceType=admin", body);

      const uploaded =
        response?.data?.data ??
        response?.data ??
        response;

      const imagePath =
        uploaded?.url ??
        uploaded?.path ??
        uploaded?.file?.url ??
        uploaded?.file?.path;

      if (!imagePath) {
        throw new Error(
          "آدرس تصویر از پاسخ سرور دریافت نشد."
        );
      }

      updateField("image", imagePath);
      setNotice("تصویر با موفقیت بارگذاری شد.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const selectMedia = (item: MediaItem) => {
    const path = getMediaPath(item);

    if (!path) {
      setError("آدرس تصویر انتخاب‌شده معتبر نیست.");
      return;
    }

    updateField("image", path);
    setMediaModalOpen(false);
  };

  const getImageSrc = (path?: string | null) => {
    if (!path) return "";
    return mediaUrl(path);
  };

  const getParentName = (category: Category) => {
    if (category.parent?.name) return category.parent.name;

    const parent = categories.find(
      (item) => String(item.id) === String(category.parentId)
    );

    return parent?.name || "دستهٔ اصلی";
  };

  const formatDate = (value?: string) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  return (
    <div className="categories-page" dir="rtl">
      <style jsx global>{`
        .categories-page {
          --cat-primary: var(--v-primary, #6750e8);
          --cat-text: var(--v-text, #202438);
          --cat-muted: var(--v-text-muted, #81869a);
          --cat-border: var(--v-border, #e9eaf1);
          --cat-surface: var(--v-card, #ffffff);
          --cat-bg: var(--v-bg, #f7f8fc);
          --cat-green: #16a673;
          --cat-red: #e05260;
          color: var(--cat-text);
          padding: 24px;
          min-height: 100%;
          background: var(--cat-bg);
          font-family: inherit;
        }

        .categories-page * {
          box-sizing: border-box;
        }

        .categories-page button,
        .categories-page input,
        .categories-page textarea,
        .categories-page select {
          font: inherit;
        }

        .categories-page button {
          cursor: pointer;
        }

        .cat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 26px;
        }

        .cat-heading {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .cat-heading-icon {
          display: grid;
          place-items: center;
          width: 54px;
          height: 54px;
          border-radius: 17px;
          color: var(--cat-primary);
          background: color-mix(in srgb, var(--cat-primary) 11%, white);
          font-size: 27px;
        }

        .cat-title {
          margin: 0 0 6px;
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .cat-subtitle {
          margin: 0;
          font-size: 13px;
          color: var(--cat-muted);
          line-height: 1.9;
        }

        .cat-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          min-height: 43px;
          padding: 0 17px;
          border: 1px solid transparent;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 700;
          transition: 0.2s ease;
          white-space: nowrap;
        }

        .cat-button-primary {
          color: #fff;
          background: var(--cat-primary);
          box-shadow: 0 5px 14px
            color-mix(in srgb, var(--cat-primary) 20%, transparent);
        }

        .cat-button-primary:hover {
          filter: brightness(1.06);
          transform: translateY(-1px);
        }

        .cat-button-light {
          color: var(--cat-text);
          border-color: var(--cat-border);
          background: var(--cat-surface);
        }

        .cat-button-light:hover {
          border-color: var(--cat-primary);
          color: var(--cat-primary);
        }

        .cat-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }

        .cat-stat {
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 21px;
          border: 1px solid var(--cat-border);
          border-radius: 17px;
          background: var(--cat-surface);
        }

        .cat-stat-icon {
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          width: 49px;
          height: 49px;
          border-radius: 15px;
          font-size: 24px;
        }

        .cat-stat-icon.purple {
          color: #6750e8;
          background: #f0edff;
        }

        .cat-stat-icon.green {
          color: #159b70;
          background: #e5f8f0;
        }

        .cat-stat-icon.orange {
          color: #d78b25;
          background: #fff4e3;
        }

        .cat-stat-icon.blue {
          color: #3478df;
          background: #eaf2ff;
        }

        .cat-stat-label {
          margin-bottom: 8px;
          color: var(--cat-muted);
          font-size: 12px;
        }

        .cat-stat-number {
          font-size: 25px;
          line-height: 1;
          font-weight: 800;
        }

        .cat-panel {
          overflow: hidden;
          border: 1px solid var(--cat-border);
          border-radius: 18px;
          background: var(--cat-surface);
        }

        .cat-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 22px;
          border-bottom: 1px solid var(--cat-border);
        }

        .cat-panel-title {
          margin: 0 0 5px;
          font-size: 15px;
          font-weight: 800;
        }

        .cat-panel-desc {
          color: var(--cat-muted);
          font-size: 12px;
        }

        .cat-filter-row {
          display: grid;
          grid-template-columns: minmax(220px, 1fr) 180px 180px;
          gap: 12px;
          padding: 18px 22px;
          border-bottom: 1px solid var(--cat-border);
        }

        .cat-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .cat-label {
          font-size: 12px;
          font-weight: 700;
          color: var(--cat-text);
        }

        .cat-input,
        .cat-select,
        .cat-textarea {
          width: 100%;
          min-width: 0;
          color: var(--cat-text);
          background: var(--cat-surface);
          border: 1px solid var(--cat-border);
          border-radius: 11px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .cat-input,
        .cat-select {
          height: 43px;
          padding: 0 12px;
        }

        .cat-textarea {
          padding: 12px;
          resize: vertical;
          min-height: 95px;
          line-height: 1.9;
        }

        .cat-input:focus,
        .cat-select:focus,
        .cat-textarea:focus {
          border-color: var(--cat-primary);
          box-shadow: 0 0 0 3px
            color-mix(in srgb, var(--cat-primary) 11%, transparent);
        }

        .cat-search-wrap {
          position: relative;
        }

        .cat-search-wrap .cat-input {
          padding-right: 39px;
        }

        .cat-search-icon {
          position: absolute;
          right: 13px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--cat-muted);
          font-size: 18px;
        }

        .cat-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .cat-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
          text-align: right;
        }

        .cat-table th {
          padding: 14px 20px;
          color: var(--cat-muted);
          background: color-mix(in srgb, var(--cat-bg) 65%, white);
          font-size: 11px;
          font-weight: 700;
        }

        .cat-table td {
          padding: 15px 20px;
          border-top: 1px solid var(--cat-border);
          font-size: 12px;
          vertical-align: middle;
        }

        .cat-table tbody tr {
          transition: background 0.15s;
        }

        .cat-table tbody tr:hover {
          background: color-mix(in srgb, var(--cat-primary) 3%, white);
        }

        .cat-product {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 200px;
        }

        .cat-thumb {
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          width: 49px;
          height: 49px;
          overflow: hidden;
          border: 1px solid var(--cat-border);
          border-radius: 12px;
          background: var(--cat-bg);
          color: var(--cat-muted);
          font-size: 22px;
        }

        .cat-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .cat-name {
          margin-bottom: 5px;
          font-size: 13px;
          font-weight: 800;
          color: var(--cat-text);
        }

        .cat-slug {
          color: var(--cat-muted);
          font-size: 11px;
          direction: ltr;
          text-align: right;
        }

        .cat-parent {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--cat-muted);
        }

        .cat-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          border-radius: 30px;
          font-size: 11px;
          font-weight: 700;
        }

        .cat-badge.active {
          color: #11845d;
          background: #e7f8f0;
        }

        .cat-badge.inactive {
          color: #b94c57;
          background: #fff0f1;
        }

        .cat-actions {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .cat-icon-button {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          border: 1px solid var(--cat-border);
          border-radius: 10px;
          background: var(--cat-surface);
          color: var(--cat-muted);
          font-size: 17px;
          transition: 0.2s;
        }

        .cat-icon-button:hover {
          color: var(--cat-primary);
          border-color: var(--cat-primary);
        }

        .cat-icon-button.danger:hover {
          color: var(--cat-red);
          border-color: var(--cat-red);
          background: #fff6f6;
        }

        .cat-empty {
          padding: 60px 20px;
          text-align: center;
          color: var(--cat-muted);
        }

        .cat-empty-icon {
          display: grid;
          place-items: center;
          width: 65px;
          height: 65px;
          margin: 0 auto 16px;
          border-radius: 20px;
          background: var(--cat-bg);
          font-size: 29px;
        }

        .cat-empty-title {
          margin-bottom: 8px;
          color: var(--cat-text);
          font-weight: 800;
          font-size: 15px;
        }

        .cat-empty-text {
          font-size: 12px;
          line-height: 1.9;
        }

        .cat-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 16px 22px;
          border-top: 1px solid var(--cat-border);
          color: var(--cat-muted);
          font-size: 12px;
        }

        .cat-alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 13px 15px;
          margin-bottom: 16px;
          border: 1px solid;
          border-radius: 12px;
          font-size: 12px;
          line-height: 1.8;
        }

        .cat-alert.error {
          color: #b53e4b;
          background: #fff1f2;
          border-color: #ffd7dc;
        }

        .cat-alert.success {
          color: #137b58;
          background: #eaf9f1;
          border-color: #c9eedc;
        }

        .cat-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(20, 23, 42, 0.55);
          backdrop-filter: blur(5px);
        }

        .cat-modal {
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 760px;
          max-height: 92vh;
          overflow: hidden;
          border: 1px solid var(--cat-border);
          border-radius: 20px;
          background: var(--cat-surface);
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.18);
        }

        .cat-modal.media-modal {
          max-width: 900px;
        }

        .cat-modal-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 20px 24px;
          border-bottom: 1px solid var(--cat-border);
        }

        .cat-modal-title {
          margin: 0 0 5px;
          font-size: 17px;
          font-weight: 800;
        }

        .cat-modal-subtitle {
          color: var(--cat-muted);
          font-size: 12px;
        }

        .cat-modal-close {
          display: grid;
          place-items: center;
          width: 37px;
          height: 37px;
          border: 1px solid var(--cat-border);
          border-radius: 11px;
          background: var(--cat-surface);
          color: var(--cat-muted);
          font-size: 20px;
        }

        .cat-modal-close:hover {
          color: var(--cat-red);
        }

        .cat-modal-body {
          overflow-y: auto;
          padding: 23px 24px;
        }

        .cat-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .cat-full {
          grid-column: 1 / -1;
        }

        .cat-section-title {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 8px 0 0;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--cat-border);
          font-size: 13px;
          font-weight: 800;
        }

        .cat-section-title .section-icon {
          color: var(--cat-primary);
          font-size: 19px;
        }

        .cat-image-picker {
          display: flex;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
        }

        .cat-image-preview {
          display: grid;
          place-items: center;
          width: 94px;
          height: 94px;
          flex: 0 0 auto;
          overflow: hidden;
          border: 1px dashed var(--cat-border);
          border-radius: 15px;
          background: var(--cat-bg);
          color: var(--cat-muted);
          font-size: 27px;
        }

        .cat-image-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .cat-image-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .cat-help {
          color: var(--cat-muted);
          font-size: 11px;
          line-height: 1.9;
        }

        .cat-switch-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 14px;
          border: 1px solid var(--cat-border);
          border-radius: 12px;
          background: var(--cat-bg);
        }

        .cat-switch {
          position: relative;
          width: 43px;
          height: 24px;
          flex: 0 0 auto;
          border: 0;
          border-radius: 20px;
          background: #c8cbd5;
          transition: 0.2s;
        }

        .cat-switch.on {
          background: var(--cat-primary);
        }

        .cat-switch::after {
          position: absolute;
          top: 3px;
          right: 3px;
          width: 18px;
          height: 18px;
          content: "";
          border-radius: 50%;
          background: white;
          transition: 0.2s;
        }

        .cat-switch.on::after {
          right: 22px;
        }

        .cat-modal-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 17px 24px;
          border-top: 1px solid var(--cat-border);
          background: var(--cat-surface);
        }

        .cat-modal-foot-right,
        .cat-modal-foot-left {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .cat-media-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-top: 18px;
        }

        .cat-media-card {
          overflow: hidden;
          padding: 0;
          border: 1px solid var(--cat-border);
          border-radius: 13px;
          text-align: right;
          background: var(--cat-surface);
          transition: 0.2s;
        }

        .cat-media-card:hover {
          border-color: var(--cat-primary);
          box-shadow: 0 5px 18px
            color-mix(in srgb, var(--cat-primary) 10%, transparent);
        }

        .cat-media-card img {
          display: block;
          width: 100%;
          height: 125px;
          object-fit: cover;
          background: var(--cat-bg);
        }

        .cat-media-name {
          display: block;
          overflow: hidden;
          padding: 10px;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
          direction: ltr;
          text-align: left;
        }

        .cat-loading {
          padding: 50px 20px;
          text-align: center;
          color: var(--cat-muted);
          font-size: 13px;
        }

        .cat-loading-icon {
          display: block;
          margin-bottom: 12px;
          font-size: 27px;
          color: var(--cat-primary);
        }

        @media (max-width: 1050px) {
          .cat-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .cat-filter-row {
            grid-template-columns: 1fr 1fr;
          }

          .cat-filter-row .cat-search-wrap {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 650px) {
          .categories-page {
            padding: 14px;
          }

          .cat-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .cat-header > .cat-button {
            width: 100%;
          }

          .cat-title {
            font-size: 19px;
          }

          .cat-stats {
            gap: 10px;
          }

          .cat-stat {
            padding: 14px;
            gap: 10px;
          }

          .cat-stat-icon {
            width: 40px;
            height: 40px;
            font-size: 20px;
          }

          .cat-stat-number {
            font-size: 21px;
          }

          .cat-filter-row {
            grid-template-columns: 1fr;
            padding: 14px;
          }

          .cat-filter-row .cat-search-wrap {
            grid-column: auto;
          }

          .cat-panel-head {
            align-items: flex-start;
            padding: 16px;
          }

          .cat-modal-overlay {
            align-items: flex-end;
            padding: 0;
          }

          .cat-modal,
          .cat-modal.media-modal {
            max-width: none;
            max-height: 95vh;
            border-radius: 20px 20px 0 0;
          }

          .cat-modal-head,
          .cat-modal-body,
          .cat-modal-foot {
            padding: 16px;
          }

          .cat-form-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .cat-full {
            grid-column: auto;
          }

          .cat-media-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .cat-media-card img {
            height: 115px;
          }

          .cat-modal-foot {
            align-items: stretch;
            flex-direction: column-reverse;
          }

          .cat-modal-foot-right,
          .cat-modal-foot-left {
            width: 100%;
          }

          .cat-modal-foot .cat-button {
            flex: 1;
          }

          .cat-footer {
            padding: 14px;
          }
        }
      `}</style>

      <div className="cat-header">
        <div className="cat-heading">
          <div className="cat-heading-icon">
            <Icon icon="solar:widget-5-bold-duotone" />
          </div>

          <div>
            <h1 className="cat-title">مدیریت دسته‌بندی‌ها</h1>
            <p className="cat-subtitle">
              دسته‌بندی‌های فروشگاه را ایجاد، ویرایش و سازمان‌دهی کنید.
            </p>
          </div>
        </div>

        <button
          className="cat-button cat-button-primary"
          onClick={openCreateModal}
          type="button"
        >
          <Icon icon="solar:add-circle-bold" width="19" />
          افزودن دسته‌بندی جدید
        </button>
      </div>

      {error && (
        <div className="cat-alert error">
          <Icon icon="solar:danger-triangle-bold" width="19" />
          <span>{error}</span>
          <button
            type="button"
            className="cat-icon-button"
            style={{ marginRight: "auto" }}
            onClick={() => setError("")}
            aria-label="بستن پیام"
          >
            <Icon icon="solar:close-circle-linear" />
          </button>
        </div>
      )}

      {notice && (
        <div className="cat-alert success">
          <Icon icon="solar:check-circle-bold" width="19" />
          <span>{notice}</span>
          <button
            type="button"
            className="cat-icon-button"
            style={{ marginRight: "auto" }}
            onClick={() => setNotice("")}
            aria-label="بستن پیام"
          >
            <Icon icon="solar:close-circle-linear" />
          </button>
        </div>
      )}

      <div className="cat-stats">
        <div className="cat-stat">
          <div className="cat-stat-icon purple">
            <Icon icon="solar:widget-5-bold-duotone" />
          </div>
          <div>
            <div className="cat-stat-label">کل دسته‌بندی‌ها</div>
            <div className="cat-stat-number">
              {stats.total.toLocaleString("fa-IR")}
            </div>
          </div>
        </div>

        <div className="cat-stat">
          <div className="cat-stat-icon green">
            <Icon icon="solar:check-circle-bold-duotone" />
          </div>
          <div>
            <div className="cat-stat-label">دسته‌بندی فعال</div>
            <div className="cat-stat-number">
              {stats.active.toLocaleString("fa-IR")}
            </div>
          </div>
        </div>

        <div className="cat-stat">
          <div className="cat-stat-icon orange">
            <Icon icon="solar:pause-circle-bold-duotone" />
          </div>
          <div>
            <div className="cat-stat-label">دسته‌بندی غیرفعال</div>
            <div className="cat-stat-number">
              {stats.inactive.toLocaleString("fa-IR")}
            </div>
          </div>
        </div>

        <div className="cat-stat">
          <div className="cat-stat-icon blue">
            <Icon icon="solar:folder-with-files-bold-duotone" />
          </div>
          <div>
            <div className="cat-stat-label">دسته‌های اصلی</div>
            <div className="cat-stat-number">
              {stats.roots.toLocaleString("fa-IR")}
            </div>
          </div>
        </div>
      </div>

      <section className="cat-panel">
        <div className="cat-panel-head">
          <div>
            <h2 className="cat-panel-title">فهرست دسته‌بندی‌ها</h2>
            <div className="cat-panel-desc">
              مشاهده و مدیریت دسته‌بندی‌های ثبت‌شده
            </div>
          </div>

          <button
            className="cat-button cat-button-light"
            onClick={() => void loadCategories()}
            type="button"
            disabled={loading}
          >
            <Icon
              icon="solar:refresh-bold"
              width="17"
              className={loading ? "cat-spin" : ""}
            />
            بروزرسانی
          </button>
        </div>

        <div className="cat-filter-row">
          <div className="cat-search-wrap">
            <Icon
              icon="solar:magnifer-linear"
              className="cat-search-icon"
            />
            <input
              className="cat-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجو بر اساس نام، آدرس یا توضیحات..."
              aria-label="جست‌وجوی دسته‌بندی"
            />
          </div>

          <select
            className="cat-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="فیلتر وضعیت"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="active">فقط فعال</option>
            <option value="inactive">فقط غیرفعال</option>
          </select>

          <select
            className="cat-select"
            value={parentFilter}
            onChange={(event) => setParentFilter(event.target.value)}
            aria-label="فیلتر دسته والد"
          >
            <option value="all">همه دسته‌ها</option>
            <option value="root">دسته‌های اصلی</option>
            {categories
              .filter(
                (category) =>
                  category.parentId == null && category.parent == null
              )
              .map((category) => (
                <option key={category.id} value={String(category.id)}>
                  زیرمجموعهٔ {category.name}
                </option>
              ))}
          </select>
        </div>

        {loading ? (
          <div className="cat-loading">
            <Icon
              icon="solar:refresh-bold"
              className="cat-loading-icon"
            />
            در حال دریافت دسته‌بندی‌ها...
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="cat-empty">
            <div className="cat-empty-icon">
              <Icon icon="solar:folder-open-bold-duotone" />
            </div>
            <div className="cat-empty-title">
              {categories.length === 0
                ? "هنوز دسته‌بندی‌ای ثبت نشده است"
                : "دسته‌بندی موردنظر پیدا نشد"}
            </div>
            <div className="cat-empty-text">
              {categories.length === 0
                ? "برای شروع، اولین دسته‌بندی فروشگاه خود را ایجاد کنید."
                : "عبارت جست‌وجو یا فیلترهای انتخاب‌شده را تغییر دهید."}
            </div>
            {categories.length === 0 && (
              <button
                type="button"
                className="cat-button cat-button-primary"
                style={{ marginTop: 18 }}
                onClick={openCreateModal}
              >
                <Icon icon="solar:add-circle-bold" width="18" />
                ایجاد اولین دسته‌بندی
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="cat-table-wrap">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>دسته‌بندی</th>
                    <th>دستهٔ والد</th>
                    <th>ترتیب</th>
                    <th>وضعیت</th>
                    <th>تاریخ ایجاد</th>
                    <th>عملیات</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCategories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <div className="cat-product">
                          <div className="cat-thumb">
                            {category.image ? (
                              <img
                                src={getImageSrc(category.image)}
                                alt={category.name}
                              />
                            ) : (
                              <Icon icon="solar:folder-bold-duotone" />
                            )}
                          </div>

                          <div>
                            <div className="cat-name">
                              {category.name}
                            </div>
                            <div className="cat-slug">
                              /{category.slug}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="cat-parent">
                          <Icon
                            icon={
                              category.parentId != null
                                ? "solar:folder-2-linear"
                                : "solar:home-2-linear"
                            }
                            width="16"
                          />
                          {getParentName(category)}
                        </span>
                      </td>

                      <td>
                        {Number(category.sortOrder ?? 0).toLocaleString(
                          "fa-IR"
                        )}
                      </td>

                      <td>
                        <span
                          className={`cat-badge ${
                            category.isActive === false
                              ? "inactive"
                              : "active"
                          }`}
                        >
                          <Icon
                            icon={
                              category.isActive === false
                                ? "solar:close-circle-bold"
                                : "solar:check-circle-bold"
                            }
                            width="15"
                          />
                          {category.isActive === false
                            ? "غیرفعال"
                            : "فعال"}
                        </span>
                      </td>

                      <td>{formatDate(category.createdAt)}</td>

                      <td>
                        <div className="cat-actions">
                          <button
                            type="button"
                            className="cat-icon-button"
                            title="ویرایش دسته‌بندی"
                            aria-label={`ویرایش ${category.name}`}
                            onClick={() => openEditModal(category)}
                          >
                            <Icon icon="solar:pen-2-linear" />
                          </button>

                          <button
                            type="button"
                            className="cat-icon-button"
                            title={
                              category.isActive === false
                                ? "فعال کردن"
                                : "غیرفعال کردن"
                            }
                            aria-label="تغییر وضعیت"
                            onClick={() => void toggleStatus(category)}
                          >
                            <Icon
                              icon={
                                category.isActive === false
                                  ? "solar:play-circle-linear"
                                  : "solar:pause-circle-linear"
                              }
                            />
                          </button>

                          <button
                            type="button"
                            className="cat-icon-button danger"
                            title="حذف دسته‌بندی"
                            aria-label={`حذف ${category.name}`}
                            onClick={() => void deleteCategory(category)}
                          >
                            <Icon icon="solar:trash-bin-trash-linear" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cat-footer">
              <span>
                نمایش{" "}
                {filteredCategories.length.toLocaleString("fa-IR")}{" "}
                دسته‌بندی از {categories.length.toLocaleString("fa-IR")}
              </span>
              <span>مدیریت دسته‌بندی‌های فروشگاه</span>
            </div>
          </>
        )}
      </section>

      {modalOpen && (
        <div
          className="cat-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="cat-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
          >
            <div className="cat-modal-head">
              <div>
                <h2
                  className="cat-modal-title"
                  id="category-modal-title"
                >
                  {editingCategory
                    ? "ویرایش دسته‌بندی"
                    : "ایجاد دسته‌بندی جدید"}
                </h2>
                <div className="cat-modal-subtitle">
                  اطلاعات دسته‌بندی و تنظیمات نمایش آن را تکمیل کنید.
                </div>
              </div>

              <button
                type="button"
                className="cat-modal-close"
                onClick={closeModal}
                aria-label="بستن"
                disabled={saving}
              >
                <Icon icon="solar:close-circle-linear" />
              </button>
            </div>

            <div className="cat-modal-body">
              {error && (
                <div className="cat-alert error">
                  <Icon icon="solar:danger-triangle-bold" width="18" />
                  {error}
                </div>
              )}

              <div className="cat-form-grid">
                <div className="cat-field">
                  <label className="cat-label" htmlFor="cat-name">
                    نام دسته‌بندی *
                  </label>
                  <input
                    id="cat-name"
                    className="cat-input"
                    value={form.name}
                    onChange={(event) => {
                      const value = event.target.value;
                      setForm((previous) => ({
                        ...previous,
                        name: value,
                        slug:
                          !editingCategory ||
                          previous.slug === createSlug(previous.name)
                            ? createSlug(value)
                            : previous.slug,
                      }));
                    }}
                    placeholder="مثلاً: پوشاک مردانه"
                    required
                  />
                </div>

                <div className="cat-field">
                  <label className="cat-label" htmlFor="cat-slug">
                    آدرس دسته‌بندی (Slug) *
                  </label>
                  <input
                    id="cat-slug"
                    className="cat-input"
                    dir="ltr"
                    value={form.slug}
                    onChange={(event) =>
                      updateField("slug", event.target.value)
                    }
                    placeholder="mens-clothing"
                    required
                  />
                  <div className="cat-help">
                    آدرس یکتا برای نمایش دسته‌بندی در سایت.
                  </div>
                </div>

                <div className="cat-field cat-full">
                  <label className="cat-label" htmlFor="cat-description">
                    توضیحات دسته‌بندی
                  </label>
                  <textarea
                    id="cat-description"
                    className="cat-textarea"
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="توضیح کوتاهی درباره این دسته‌بندی بنویسید..."
                    rows={3}
                  />
                </div>

                <div className="cat-field cat-full">
                  <label className="cat-label">تصویر دسته‌بندی</label>

                  <div className="cat-image-picker">
                    <div className="cat-image-preview">
                      {form.image ? (
                        <img
                          src={getImageSrc(form.image)}
                          alt="پیش‌نمایش تصویر دسته‌بندی"
                        />
                      ) : (
                        <Icon icon="solar:gallery-add-bold-duotone" />
                      )}
                    </div>

                    <div>
                      <div className="cat-image-actions">
                        <button
                          type="button"
                          className="cat-button cat-button-light"
                          onClick={() => void openMediaModal()}
                        >
                          <Icon icon="solar:gallery-bold" width="17" />
                          انتخاب از گالری
                        </button>

                        <label className="cat-button cat-button-light">
                          <Icon icon="solar:upload-bold" width="17" />
                          {uploading
                            ? "در حال بارگذاری..."
                            : "بارگذاری تصویر"}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={uploading}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              void uploadImage(file);
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>

                        {form.image && (
                          <button
                            type="button"
                            className="cat-button cat-button-light"
                            onClick={() => updateField("image", "")}
                          >
                            <Icon icon="solar:trash-bin-trash-linear" />
                            حذف تصویر
                          </button>
                        )}
                      </div>

                      <p className="cat-help">
                        تصویر مناسب با کیفیت خوب انتخاب کنید. فرمت تصویر
                        باید معتبر باشد.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="cat-section-title cat-full">
                  <Icon
                    icon="solar:folder-with-files-bold-duotone"
                    className="section-icon"
                  />
                  ساختار و نمایش
                </div>

                <div className="cat-field">
                  <label className="cat-label" htmlFor="cat-parent">
                    دستهٔ والد
                  </label>
                  <select
                    id="cat-parent"
                    className="cat-select"
                    value={form.parentId}
                    onChange={(event) =>
                      updateField("parentId", event.target.value)
                    }
                  >
                    <option value="">دستهٔ اصلی (بدون والد)</option>
                    {categories
                      .filter(
                        (category) =>
                          String(category.id) !==
                          String(editingCategory?.id ?? "")
                      )
                      .map((category) => (
                        <option
                          key={category.id}
                          value={String(category.id)}
                        >
                          {category.name}
                        </option>
                      ))}
                  </select>
                  <div className="cat-help">
                    برای ساخت زیرمجموعه، دستهٔ والد را انتخاب کنید.
                  </div>
                </div>

                <div className="cat-field">
                  <label className="cat-label" htmlFor="cat-sort">
                    ترتیب نمایش
                  </label>
                  <input
                    id="cat-sort"
                    type="number"
                    className="cat-input"
                    value={form.sortOrder}
                    onChange={(event) =>
                      updateField(
                        "sortOrder",
                        Number(event.target.value) || 0
                      )
                    }
                    min={0}
                  />
                  <div className="cat-help">
                    عدد کمتر معمولاً به معنی نمایش در اولویت بالاتر است.
                  </div>
                </div>

                <div className="cat-switch-row cat-full">
                  <div>
                    <div className="cat-label">وضعیت دسته‌بندی</div>
                    <div className="cat-help">
                      {form.isActive
                        ? "این دسته‌بندی فعال است."
                        : "این دسته‌بندی غیرفعال است."}
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.isActive}
                    aria-label="فعال یا غیرفعال کردن دسته‌بندی"
                    className={`cat-switch ${
                      form.isActive ? "on" : ""
                    }`}
                    onClick={() =>
                      updateField("isActive", !form.isActive)
                    }
                  />
                </div>

                <div className="cat-section-title cat-full">
                  <Icon
                    icon="solar:globus-bold-duotone"
                    className="section-icon"
                  />
                  تنظیمات سئو
                </div>

                <div className="cat-field cat-full">
                  <label className="cat-label" htmlFor="cat-meta-title">
                    عنوان سئو (Meta Title)
                  </label>
                  <input
                    id="cat-meta-title"
                    className="cat-input"
                    value={form.metaTitle}
                    onChange={(event) =>
                      updateField("metaTitle", event.target.value)
                    }
                    placeholder="عنوانی مناسب برای موتورهای جست‌وجو"
                    maxLength={70}
                  />
                  <div className="cat-help">
                    {form.metaTitle.length.toLocaleString("fa-IR")} از ۷۰
                    کاراکتر
                  </div>
                </div>

                <div className="cat-field cat-full">
                  <label
                    className="cat-label"
                    htmlFor="cat-meta-description"
                  >
                    توضیحات سئو (Meta Description)
                  </label>
                  <textarea
                    id="cat-meta-description"
                    className="cat-textarea"
                    value={form.metaDescription}
                    onChange={(event) =>
                      updateField("metaDescription", event.target.value)
                    }
                    placeholder="توضیح کوتاه و جذاب برای نتیجه جست‌وجو..."
                    rows={3}
                    maxLength={170}
                  />
                  <div className="cat-help">
                    {form.metaDescription.length.toLocaleString("fa-IR")} از
                    ۱۷۰ کاراکتر
                  </div>
                </div>
              </div>
            </div>

            <div className="cat-modal-foot">
              <div className="cat-modal-foot-right">
                <button
                  type="button"
                  className="cat-button cat-button-light"
                  onClick={closeModal}
                  disabled={saving}
                >
                  انصراف
                </button>
              </div>

              <div className="cat-modal-foot-left">
                <button
                  type="button"
                  className="cat-button cat-button-primary"
                  onClick={() => void saveCategory()}
                  disabled={saving || uploading}
                >
                  {saving ? (
                    <>
                      <Icon icon="solar:refresh-bold" width="17" />
                      در حال ذخیره...
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:diskette-bold" width="18" />
                      {editingCategory
                        ? "ذخیره تغییرات"
                        : "ایجاد دسته‌بندی"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {mediaModalOpen && (
        <div
          className="cat-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setMediaModalOpen(false);
            }
          }}
        >
          <section
            className="cat-modal media-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cat-media-title"
          >
            <div className="cat-modal-head">
              <div>
                <h2 className="cat-modal-title" id="cat-media-title">
                  انتخاب تصویر از گالری
                </h2>
                <div className="cat-modal-subtitle">
                  روی تصویر موردنظر کلیک کنید تا برای دسته‌بندی انتخاب شود.
                </div>
              </div>

              <button
                type="button"
                className="cat-modal-close"
                onClick={() => setMediaModalOpen(false)}
                aria-label="بستن گالری"
              >
                <Icon icon="solar:close-circle-linear" />
              </button>
            </div>

            <div className="cat-modal-body">
              <div className="cat-search-wrap">
                <Icon
                  icon="solar:magnifer-linear"
                  className="cat-search-icon"
                />
                <input
                  className="cat-input"
                  value={mediaSearch}
                  onChange={(event) =>
                    setMediaSearch(event.target.value)
                  }
                  placeholder="جست‌وجوی نام تصویر..."
                  aria-label="جست‌وجوی تصویر"
                />
              </div>

              {mediaLoading ? (
                <div className="cat-loading">
                  <Icon
                    icon="solar:refresh-bold"
                    className="cat-loading-icon"
                  />
                  در حال دریافت تصاویر...
                </div>
              ) : filteredMedia.length === 0 ? (
                <div className="cat-empty">
                  <div className="cat-empty-icon">
                    <Icon icon="solar:gallery-wide-linear" />
                  </div>
                  <div className="cat-empty-title">
                    تصویری پیدا نشد
                  </div>
                  <div className="cat-empty-text">
                    تصاویر موجود در گالری یا عبارت جست‌وجو را بررسی کنید.
                  </div>
                </div>
              ) : (
                <div className="cat-media-grid">
                  {filteredMedia.map((item, index) => {
                    const path = getMediaPath(item);

                    return (
                      <button
                        type="button"
                        className="cat-media-card"
                        key={item.id ?? path ?? index}
                        onClick={() => selectMedia(item)}
                        disabled={!path}
                        title="انتخاب تصویر"
                      >
                        <img
                          src={getImageSrc(path)}
                          alt={item.filename || item.name || "تصویر گالری"}
                          loading="lazy"
                        />
                        <span className="cat-media-name">
                          {item.filename ||
                            item.name ||
                            path.split("/").pop() ||
                            "تصویر"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="cat-modal-foot">
              <div className="cat-help">
                تعداد تصاویر: {filteredMedia.length.toLocaleString("fa-IR")}
              </div>
              <button
                type="button"
                className="cat-button cat-button-light"
                onClick={() => setMediaModalOpen(false)}
              >
                بستن گالری
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
