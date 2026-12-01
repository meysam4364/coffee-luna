"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Icon } from "@iconify/react";

interface Template {
  type: string;
  titleTemplate: string;
  messageTemplate: string | null;
  emailSubject: string | null;
  emailHtml: string | null;
  smsTemplate: string | null;
  channels: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  smsEnabled: boolean;
smsBodyId: string | null;
}

const LABELS: Record<string, string> = {
  order_confirmed: "تأیید سفارش",
  order_paid: "پرداخت سفارش",
  order_status_change: "تغییر وضعیت سفارش",
  order_shipped: "ارسال سفارش",
  order_cancelled: "لغو سفارش",
  stock_alert: "هشدار موجودی",
};

export default function NotificationTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Template>>({});

  useEffect(() => {
    api
      .get<Template[]>("/notification-templates")
      .then(setTemplates)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const startEdit = (tpl: Template) => {
    setEditing(tpl.type);
    setEditForm({ ...tpl });
  };

  const save = async () => {
    if (!editing) return;
    try {
      await api.put(`/notification-templates/${editing}`, editForm);
      const updated = templates.map((t) =>
        t.type === editing ? { ...t, ...editForm } : t,
      );
      setTemplates(updated);
      setEditing(null);
    } catch (e) {
      alert("خطا در ذخیره");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-xl animate-pulse"
            style={{ background: "#e5e7eb" }}
          />
        ))}
      </div>
    );
  }


return (
  <div className="max-w-6xl mx-auto pb-10 space-y-6">
    {/* Header */}
    <div className="rounded-2xl p-6 border bg-gradient-to-l from-[var(--v-primary)]/10 to-transparent"
      style={{ borderColor: "var(--v-border)" }}
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--v-primary)]/15">
          <Icon
            icon="tabler:template"
            className="w-7 h-7"
            style={{ color: "var(--v-primary)" }}
          />
        </div>
        <div>
          <h1 className="text-xl font-extrabold">قالب پیام‌ها</h1>
          <p className="text-xs mt-1" style={{ color: "var(--v-text-secondary)" }}>
            مدیریت و شخصی‌سازی اعلان‌های فروشگاه
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl p-4 bg-[var(--v-card)]/70">
        <div className="flex items-center gap-2 mb-2">
          <Icon icon="tabler:code" className="w-4 h-4" />
          <span className="text-xs font-bold">متغیرهای قابل استفاده</span>
        </div>
        <div className="flex flex-wrap gap-2" dir="ltr">
          {["{orderNumber}", "{amount}", "{userName}", "{status}", "{statusLabel}", "{trackingCode}"].map((item) => (
            <code
              key={item}
              className="text-xs rounded-lg px-3 py-2 border bg-[var(--v-bg)]"
              style={{ borderColor: "var(--v-border)" }}
            >
              {item}
            </code>
          ))}
        </div>
      </div>
    </div>

    {/* Templates */}
    <div className="space-y-4">
      {templates.map((tpl) => (
        <div
          key={tpl.type}
          className="rounded-2xl border overflow-hidden transition-all duration-200 hover:shadow-md"
          style={{
            background: "var(--v-card)",
            borderColor: "var(--v-border)",
          }}
        >
          {editing === tpl.type ? (
            <div className="p-5 md:p-6 space-y-5">
              {/* Edit header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
                style={{ borderColor: "var(--v-border)" }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--v-primary)]/10">
                    <Icon icon="tabler:edit" className="w-5 h-5" style={{ color: "var(--v-primary)" }} />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm">
                      {LABELS[tpl.type] || tpl.type}
                    </h2>
                    <p className="text-xs mt-1" style={{ color: "var(--v-text-secondary)" }}>
                      ویرایش تنظیمات اعلان
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={save}
                    className="v-btn v-btn-primary text-xs px-5 flex items-center gap-2"
                  >
                    <Icon icon="tabler:device-floppy" className="w-4 h-4" />
                    ذخیره تغییرات
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="v-btn text-xs px-4"
                  >
                    انصراف
                  </button>
                </div>
              </div>

              {/* Form fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold block mb-2">
                    عنوان اعلان درون‌برنامه‌ای
                  </label>
                  <input
                    value={editForm.titleTemplate || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, titleTemplate: e.target.value })
                    }
                    className="v-input text-sm w-full"
                    dir="rtl"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-2">
                    موضوع ایمیل
                  </label>
                  <input
                    value={editForm.emailSubject || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, emailSubject: e.target.value })
                    }
                    className="v-input text-sm w-full"
                    dir="rtl"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-bold block mb-2">
                    متن اعلان درون‌برنامه‌ای
                  </label>
                  <textarea
                    value={editForm.messageTemplate || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, messageTemplate: e.target.value })
                    }
                    className="v-input text-sm w-full"
                    dir="rtl"
                    rows={3}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-bold block mb-2">
                    قالب پیامک متنی
                  </label>
                  <textarea
                    value={editForm.smsTemplate || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, smsTemplate: e.target.value })
                    }
                    className="v-input text-sm w-full"
                    dir="rtl"
                    rows={3}
                    placeholder="سفارش {orderNumber} به مبلغ {amount} ریال ثبت شد."
                  />
                  <p className="text-[11px] mt-2" style={{ color: "var(--v-text-secondary)" }}>
                    در صورت استفاده از Body ID، ارسال از قالب الگویی ملی پیامک انجام می‌شود.
                  </p>
                </div>

                {/* SMS settings */}
                <div className="md:col-span-2 rounded-2xl border p-4 md:p-5 space-y-4"
                  style={{
                    borderColor: editForm.smsEnabled ? "var(--v-primary)" : "var(--v-border)",
                    background: editForm.smsEnabled ? "var(--v-primary)/5" : "var(--v-bg)",
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--v-primary)]/10">
                        <Icon icon="tabler:message-sms" className="w-5 h-5" style={{ color: "var(--v-primary)" }} />
                      </div>
                      <div>
                        <p className="text-sm font-bold">ارسال پیامک</p>
                        <p className="text-xs mt-1" style={{ color: "var(--v-text-secondary)" }}>
                          فعال‌سازی ارسال پیامک برای این رویداد
                        </p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={editForm.smsEnabled ?? false}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          const channels = (editForm.channels || "in_app,email")
                            .split(",")
                            .map((channel) => channel.trim())
                            .filter(Boolean)
                            .filter((channel) => channel !== "sms");

                          if (enabled) channels.push("sms");

                          setEditForm({
                            ...editForm,
                            smsEnabled: enabled,
                            channels: channels.join(","),
                          });
                        }}
                      />
                      <div className="w-11 h-6 rounded-full bg-gray-300 peer-checked:bg-[var(--v-primary)] transition-colors after:content-[''] after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:-translate-x-5" />
                    </label>
                  </div>

                  {editForm.smsEnabled && (
                    <div className="pt-4 border-t space-y-2" style={{ borderColor: "var(--v-border)" }}>
                      <label className="text-xs font-bold block">
                        کد قالب ملی پیامک (Body ID)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={editForm.smsBodyId || ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, smsBodyId: e.target.value })
                        }
                        className="v-input text-sm w-full md:max-w-sm"
                        dir="ltr"
                        placeholder="مثلاً 586483"
                      />
                      <p className="text-[11px]" style={{ color: "var(--v-text-secondary)" }}>
                        کد قالب تأییدشده در پنل ملی پیامک را وارد کن.
                      </p>
                    </div>
                  )}
                </div>

                {/* Channels */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold block mb-2">
                    کانال‌های ارسال
                  </label>
                  <input
                    value={editForm.channels || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, channels: e.target.value })
                    }
                    className="v-input text-sm w-full"
                    dir="ltr"
                    placeholder="in_app,email,sms"
                  />
                  <p className="text-[11px] mt-2" style={{ color: "var(--v-text-secondary)" }}>
                    کانال‌های فعال را با کاما از هم جدا کن.
                  </p>
                </div>

                {/* Email HTML */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold block mb-2">
                    قالب HTML ایمیل
                  </label>
                  <textarea
                    value={editForm.emailHtml || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, emailHtml: e.target.value })
                    }
                    className="v-input text-sm w-full font-mono"
                    dir="ltr"
                    rows={6}
                  />
                </div>
              </div>

              {/* Active status */}
              <div className="flex items-center justify-between rounded-xl p-4 border"
                style={{ borderColor: "var(--v-border)" }}
              >
                <div className="flex items-center gap-2">
                  <Icon icon="tabler:power" className="w-5 h-5" />
                  <div>
                    <p className="text-sm font-bold">وضعیت قالب</p>
                    <p className="text-xs mt-1" style={{ color: "var(--v-text-secondary)" }}>
                      فعال یا غیرفعال کردن کل اعلان
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.isActive ?? true}
                    onChange={(e) =>
                      setEditForm({ ...editForm, isActive: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--v-primary)]"
                  />
                  فعال
                </label>
              </div>
            </div>
          ) : (
            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--v-primary)]/10 shrink-0">
                    <Icon icon="tabler:bell" className="w-5 h-5" style={{ color: "var(--v-primary)" }} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm truncate">
                      {LABELS[tpl.type] || tpl.type}
                    </h3>
                    <p className="text-[11px] mt-1" style={{ color: "var(--v-text-secondary)" }}>
                      {tpl.type}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => startEdit(tpl)}
                  className="v-btn v-btn-primary text-xs px-4 flex items-center gap-2 shrink-0"
                >
                  <Icon icon="tabler:edit" className="w-4 h-4" />
                  ویرایش
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                <span className={`text-[11px] rounded-lg px-3 py-1.5 ${tpl.isActive ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-500"}`}>
                  {tpl.isActive ? "قالب فعال" : "قالب غیرفعال"}
                </span>
                <span className={`text-[11px] rounded-lg px-3 py-1.5 ${tpl.smsEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-gray-500/10 text-gray-500"}`}>
                  {tpl.smsEnabled ? "پیامک فعال" : "پیامک غیرفعال"}
                </span>
                {tpl.smsBodyId && (
                  <span className="text-[11px] rounded-lg px-3 py-1.5 bg-[var(--v-primary)]/10"
                    style={{ color: "var(--v-primary)" }}
                    dir="ltr"
                  >
                    Body ID: {tpl.smsBodyId}
                  </span>
                )}
              </div>

              <div className="mt-4 pt-4 border-t space-y-2 text-xs"
                style={{ borderColor: "var(--v-border)", color: "var(--v-text-secondary)" }}
              >
                <p>
                  <span className="font-bold">کانال‌ها:</span>{" "}
                  <span dir="ltr">{tpl.channels}</span>
                </p>
                {tpl.messageTemplate && (
                  <p className="break-words">
                    <span className="font-bold">متن اعلان:</span>{" "}
                    {tpl.messageTemplate}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
);

}
