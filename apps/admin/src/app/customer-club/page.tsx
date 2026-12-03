"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";

type Rule = {
  id: number;
  type: "ABANDONED_CART" | "WIN_BACK";
  name: string;
  isActive: boolean;
  delayDays: number;
  stepOrder: number;
  messageTemplate: string;
  couponType?: "percent" | "fixed" | null;
  couponValue?: number | null;
  couponMinOrder?: number | null;
  couponMaxOrder?: number | null;
  couponMaxDiscountAmount?: number | null;
  couponMaxUses?: number | null;
  couponStartsAt?: string | null;
  couponExpiresAt?: string | null;
};

type Campaign = {
  id: number;
  name: string;
  messageTemplate: string;
  audienceType: "ALL_WITH_PHONE" | "NO_PURCHASE" | "NOT_PURCHASED_SINCE";
  audienceConfig?: {
  since?: string;
  manualPhones?: string[];
} | null;
  createdAt?: string;
  status: string;
};

type AudiencePreview = {
  campaignId: number;
  audienceType: string;
  total: number;
  preview: Array<{
    id: number;
    name?: string | null;
    phone?: string | null;
    family?: string | null;
    sendStatus?: string;
    sendError?: string | null;
    sentAt?: string | null;
    source?: "CUSTOMER" | "MANUAL";
  }>;
  sendsSms: boolean;
};

type QueueItem = {
  cartId?: number;
  userId?: number;
  ruleId?: number;
  stepOrder?: number;
  phone?: string;
  message?: string;
  scheduledAt?: string;
  couponRequired?: boolean;
};

type QueuePreview = {
  now?: string;
  total?: number;
  candidates?: number;
  preview?: QueueItem[];
  smsSent?: boolean;
  sendsSms?: boolean;
  [key: string]: unknown;
};

type Health = { ok: boolean; module?: string };



const panelClass =
  "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm";
const inputClass =
  "w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const buttonClass =
  "rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "خطای ناشناخته رخ داد.";
}

function audienceLabel(type: string) {
  switch (type) {
    case "ALL_WITH_PHONE":
      return "همه کاربران دارای شماره تماس";
    case "NO_PURCHASE":
      return "کاربران بدون خرید موفق";
    case "NOT_PURCHASED_SINCE":
      return "بدون خرید موفق از تاریخ مشخص";
    default:
      return type;
  }
}

function ruleTypeLabel(type: string) {
  return type === "ABANDONED_CART" ? "سبد خرید رهاشده" : "بازگشت مشتری";
}

export default function CustomerClubPage() {
  const [showCampaigns, setShowCampaigns] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showTestSms, setShowTestSms] = useState(false);
  const [health, setHealth] = useState<Health | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
const [couponMinOrder, setCouponMinOrder] = useState("");
const [couponMaxOrder, setCouponMaxOrder] = useState("");
const [couponMaxDiscountAmount, setCouponMaxDiscountAmount] = useState("");
const [couponMaxUses, setCouponMaxUses] = useState("");
const [couponExpiryDays, setCouponExpiryDays] = useState("0");
  const [ruleType, setRuleType] =
    useState<"ABANDONED_CART" | "WIN_BACK">("ABANDONED_CART");
  const [ruleName, setRuleName] = useState("");
  const [delayDays, setDelayDays] = useState("4");
  const [stepOrder, setStepOrder] = useState("1");
  const [ruleMessage, setRuleMessage] = useState(
    "سلام {{name}} سبد خرید شما هنوز منتظر شماست."
  );
  const [couponType, setCouponType] = useState("");
  const [couponValue, setCouponValue] = useState("");

  const [campaignName, setCampaignName] = useState("");
  const [manualPhones, setManualPhones] = useState("");
  const [campaignMessage, setCampaignMessage] = useState(
    "سلام {{name}} برای خرید بعدی شما پیشنهادی داریم."
  );
  const [audienceType, setAudienceType] =
    useState<Campaign["audienceType"]>("ALL_WITH_PHONE");
  const [sinceDate, setSinceDate] = useState("");
  const [audienceResult, setAudienceResult] =
    useState<AudiencePreview | null>(null);

  const [queueResult, setQueueResult] = useState<QueuePreview | null>(null);
  const [testPhone, setTestPhone] = useState("");
  const [testMessage, setTestMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [healthResult, ruleResult, campaignResult] = await Promise.all([
        api.get<Health>("/admin/customer-club/health"),
        api.get<Rule[]>("/admin/customer-club/rules"),
        api.get<Campaign[]>("/admin/customer-club/campaigns"),
      ]);

      setHealth(healthResult);
      setRules(ruleResult);
      setCampaigns(campaignResult);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const body: Record<string, unknown> = {
        type: ruleType,
        name: ruleName.trim(),
        isActive: true,
        delayDays: Number(delayDays),
        stepOrder: Number(stepOrder),
        messageTemplate: ruleMessage.trim(),
      };

      if (couponType) {
  body.couponType = couponType;
  body.couponValue = Number(couponValue);

  if (couponMinOrder !== "") {
    body.couponMinOrder = Number(couponMinOrder);
  }

  if (couponMaxOrder !== "") {
    body.couponMaxOrder = Number(couponMaxOrder);
  }

  if (couponMaxDiscountAmount !== "") {
    body.couponMaxDiscountAmount = Number(couponMaxDiscountAmount);
  }

  if (couponMaxUses !== "") {
    body.couponMaxUses = Number(couponMaxUses);
  }

body.couponExpiryDays = Number(couponExpiryDays);
}
      setCouponExpiryDays("0");
      await api.post<Rule>("/admin/customer-club/rules", body);
      setRuleName("");
      setNotice("قانون جدید با موفقیت ایجاد شد.");
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleRule(rule: Rule) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await api.patch<Rule>(
        `/admin/customer-club/rules/${rule.id}/active`,
        { isActive: !rule.isActive }
      );
      setNotice("وضعیت قانون بهروزرسانی شد.");
      await loadData();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

async function handleCreateCampaign(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError("");
  setNotice("");
  setAudienceResult(null);

  const parsedManualPhones = manualPhones
    .split(/[\n,;]+/)
    .map((phone) => phone.trim())
    .filter(Boolean);

  if (parsedManualPhones.length > 500) {
    setError("حداکثر ۵۰۰ شماره موبایل دستی می‌توان وارد کرد.");
    return;
  }

  setBusy(true);

  try {
    const body: Record<string, unknown> = {
      name: campaignName.trim(),
      messageTemplate: campaignMessage.trim(),
      audienceType,
    };

    if (parsedManualPhones.length > 0) {
      body.manualPhones = parsedManualPhones;
    }

    if (audienceType === "NOT_PURCHASED_SINCE") {
      if (!sinceDate) {
        setError("برای این نوع مخاطب تاریخ الزامی است.");
        return;
      }

      body.audienceConfig = {
        since: new Date(`${sinceDate}T00:00:00`).toISOString(),
      };
    }

    await api.post<Campaign>("/admin/customer-club/campaigns", body);

    setCampaignName("");
    setManualPhones("");

    setNotice("کمپین ایجاد شد.");
    await loadData();
  } catch (err) {
    setError(errorMessage(err));
  } finally {
    setBusy(false);
  }
}



  async function previewAudience(campaignId: number) {
    setBusy(true);
    setError("");
    setNotice("");
    setAudienceResult(null);

    try {
      const result = await api.get<AudiencePreview>(
        `/admin/customer-club/campaigns/${campaignId}/audience-preview`
      );
      setAudienceResult(result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }


async function sendCampaign(campaign: Campaign) {
  if (campaign.status !== "DRAFT") {
    setError("فقط کمپین پیش‌نویس قابل ارسال است.");
    return;
  }

  const confirmed = window.confirm(
    `آیا از شروع ارسال کمپین «${campaign.name}» مطمئن هستید؟ پیامک برای مخاطبان واجد شرایط ارسال خواهد شد.`
  );

  if (!confirmed) return;

  setBusy(true);
  setError("");
  setNotice("");
  setAudienceResult(null);

  try {
    const result = await api.post<{
      campaignId: number;
      status: string;
      eligibleCount: number;
      queuedCount: number;
      sendsSms: boolean;
      message: string;
    }>(`/admin/customer-club/campaigns/${campaign.id}/send`, {});

    setNotice(
      `کمپین در صف قرار گرفت. تعداد مخاطبان: ${result.eligibleCount}، رکوردهای جدید صف: ${result.queuedCount}.`
    );

    await loadData();
  } catch (err) {
    setError(errorMessage(err));
  } finally {
    setBusy(false);
  }
}


  async function previewQueue() {
    setBusy(true);
    setError("");
    setNotice("");
    setQueueResult(null);

    try {
      const result = await api.get<QueuePreview>(
        "/admin/customer-club/abandoned-cart/queue-preview"
      );
      setQueueResult(result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function enqueueReminders() {
    const approved = window.confirm(
      "این عملیات برای موارد واجد شرایط رکوردهای PENDING در دیتابیس ایجاد میکند. ارسال پیامک انجام نمیشود. ادامه میدهید"
    );

    if (!approved) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await api.post<{
        candidates: number;
        created: number;
        duplicatesSkipped: number;
        smsSent: boolean;
      }>("/admin/customer-club/abandoned-cart/enqueue", {});

      setNotice(
        `نتیجه صفگذاری: ${result.created} رکورد جدید ${result.duplicatesSkipped} مورد تکراری ردشده. ارسال پیامک: ${
          result.smsSent ? "انجام شده" : "انجام نشده"
        }.`
      );
      await previewQueue();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function sendTestSms(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  const confirmed = window.confirm(
    `پیامک آزمایشی واقعاً برای شماره ${testPhone} ارسال شود؟`,
  );

  if (!confirmed) return;

  setBusy(true);
  setError("");
  setNotice("");

  try {
    const result = await api.post<{
      accepted: boolean;
      provider: string;
    }>("/admin/customer-club/sms-test", {
      phone: testPhone.trim(),
      message: testMessage.trim(),
    });

    setNotice(
      `درخواست ارسال پیامک ثبت شد. سرویس ارسال: ${result.provider}`,
    );
  } catch (err) {
    setError(errorMessage(err));
  } finally {
    setBusy(false);
  }
}

return (
  <main
    dir="rtl"
    className="mx-auto max-w-7xl space-y-6 bg-slate-50/50 p-4 md:p-7"
  >
    {/* Header */}
    <header className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-700 via-blue-700 to-sky-600 p-6 text-white shadow-lg shadow-blue-900/10 md:p-8">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
        <div>
          <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs text-blue-50">
            مدیریت ارتباط با مشتریان
          </span>

          <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">
            باشگاه مشتریان
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-7 text-blue-100">
            مشتریان وفادار را حفظ کن و با کمپین‌های هدفمند، ارتباط مؤثرتری
            با آن‌ها بساز.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading || busy}
          className="rounded-xl border border-white/30 bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-50"
        >
          {loading ? "در حال دریافت..." : "به‌روزرسانی اطلاعات"}
        </button>
      </div>

      <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" />
    </header>

    {/* Statistics */}
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm">
        <div className="text-sm font-medium text-blue-700">
          تعداد کل قوانین
        </div>
        <div className="mt-3 flex items-end justify-between">
          <span className="text-3xl font-extrabold text-blue-800">
            {rules.length}
          </span>
          <span className="rounded-xl bg-blue-100 px-3 py-2 text-xs text-blue-700">
            قوانین ثبت‌شده
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
        <div className="text-sm font-medium text-emerald-700">
          قوانین فعال
        </div>
        <div className="mt-3 flex items-end justify-between">
          <span className="text-3xl font-extrabold text-emerald-800">
            {rules.filter((rule) => rule.isActive).length}
          </span>
          <span className="rounded-xl bg-emerald-100 px-3 py-2 text-xs text-emerald-700">
            در حال اجرا
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm">
        <div className="text-sm font-medium text-violet-700">
          کمپین‌ها
        </div>
        <div className="mt-3 flex items-end justify-between">
          <span className="text-3xl font-extrabold text-violet-800">
            {campaigns.length}
          </span>
          <span className="rounded-xl bg-violet-100 px-3 py-2 text-xs text-violet-700">
            کمپین ثبت‌شده
          </span>
        </div>
      </div>
    </section>

    {/* Service Status */}
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div>
        <h2 className="font-semibold text-slate-800">
          وضعیت سرویس باشگاه مشتریان
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          وضعیت اتصال و دسترسی به اطلاعات
        </p>
      </div>

      <span
        className={`rounded-full px-4 py-2 text-xs font-semibold ${
          health?.ok
            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border border-slate-200 bg-slate-100 text-slate-600"
        }`}
      >
        {health?.ok ? "● سرویس متصل است" : "● وضعیت نامشخص"}
      </span>
    </section>

    {/* Messages */}
    {error && (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {error}
      </div>
    )}

    {notice && (
      <div
        role="status"
        className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
      >
        {notice}
      </div>
    )}

    {loading ? (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        در حال دریافت اطلاعات...
      </div>
    ) : (
      <>


{/* Test SMS */}
<section className={panelClass}>
  <button
    type="button"
    onClick={() => setShowTestSms((prev) => !prev)}
    className="flex w-full items-center justify-between text-right"
  >
    <div>
      <h2 className="text-lg font-bold text-slate-800">
        ارسال پیامک آزمایشی
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        ارسال مستقیم پیامک بدون ایجاد کمپین یا رکورد صف
      </p>
    </div>

    <span className="text-xl text-slate-500">
      {showTestSms ? "−" : "+"}
    </span>
  </button>

  {showTestSms && (
    <form
      onSubmit={sendTestSms}
      className="mt-5 grid gap-4 border-t border-slate-100 pt-5"
    >
      <label className="space-y-2 text-sm">
        <span className="font-medium text-slate-700">
          شماره موبایل
        </span>
        <input
          className={inputClass}
          type="tel"
          dir="ltr"
          required
          maxLength={16}
          pattern="\+?[0-9]{8,15}"
          value={testPhone}
          onChange={(e) => setTestPhone(e.target.value)}
          placeholder="+989121234567"
        />
      </label>

      <label className="space-y-2 text-sm">
        <span className="font-medium text-slate-700">
          متن پیامک
        </span>
        <textarea
          className={inputClass}
          rows={4}
          required
          maxLength={1000}
          value={testMessage}
          onChange={(e) => setTestMessage(e.target.value)}
          placeholder="متن پیام آزمایشی را وارد کن..."
        />
        <span className="text-xs text-slate-400">
          حداکثر ۱۰۰۰ کاراکتر
        </span>
      </label>

      <div>
        <button
          type="submit"
          disabled={busy || !testPhone.trim() || !testMessage.trim()}
          className={buttonClass}
        >
          {busy ? "در حال ارسال..." : "ارسال پیامک آزمایشی"}
        </button>
      </div>
    </form>
  )}
</section>


        {/* Rules */}
<section className={panelClass}>
  <button
    type="button"
    onClick={() => setShowRules((prev) => !prev)}
    className="flex w-full items-center justify-between p-5 text-right"
  >
    <div>
      <h2 className="text-lg font-bold text-slate-800">
        قوانین باشگاه
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        مدیریت قوانین بازگشت مشتری و سبد خرید رهاشده
      </p>
    </div>

    <div className="flex items-center gap-3">
      <span className="rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700">
        {rules.length} قانون
      </span>
      <span className="text-xl text-slate-500">
        {showRules ? "−" : "+"}
      </span>
    </div>
  </button>

  {showRules && (
    <>


          {/* Rules List */}
          <div className="p-4 md:p-5">
            {rules.length > 0 ? (
              <div className="space-y-3">
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-100 hover:bg-blue-50/30"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-800">
                          {rule.name}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            rule.isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {rule.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>{ruleTypeLabel(rule.type)}</span>
                        <span>تأخیر: {rule.delayDays} روز</span>
                        <span>مرحله: {rule.stepOrder}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleRule(rule)}
                      className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                    >
                      {rule.isActive ? "غیرفعال کردن" : "فعال کردن"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-400">
                هنوز قانونی ثبت نشده است.
              </div>
            )}
          </div>

          {/* Create Rule */}
          <div className="border-t border-slate-100 bg-slate-50/70 p-5">
            <h3 className="font-bold text-slate-800">
              ایجاد قانون جدید
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              اطلاعات قانون و پیام موردنظر را وارد کن.
            </p>

            <form
              onSubmit={handleCreateRule}
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">نام قانون</span>
                <input
                  className={inputClass}
                  required
                  maxLength={120}
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="مثلاً یادآوری سبد خرید"
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">نوع قانون</span>
                <select
                  className={inputClass}
                  value={ruleType}
                  onChange={(e) =>
                    setRuleType(e.target.value as typeof ruleType)
                  }
                >
                  <option value="ABANDONED_CART">سبد خرید رهاشده</option>
                  <option value="WIN_BACK">بازگشت مشتری</option>
                </select>
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">
                  تأخیر (روز)
                </span>
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  required
                  value={delayDays}
                  onChange={(e) => setDelayDays(e.target.value)}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">
                  شماره مرحله
                </span>
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  required
                  value={stepOrder}
                  onChange={(e) => setStepOrder(e.target.value)}
                />
              </label>

              <label className="space-y-2 text-sm sm:col-span-2">
                <span className="font-medium text-slate-700">
                  قالب پیام
                </span>
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={1000}
                  required
                  value={ruleMessage}
                  onChange={(e) => setRuleMessage(e.target.value)}
                  placeholder="متن پیام خود را بنویس..."
                />
                <span className="block text-xs text-slate-400">
                 نام مشتری: {"{{name}}"} · نام خانوادگی: {"{{family}}"} · کد تخفیف: {"{{couponCode}}"}
                </span>
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">
                  نوع تخفیف
                </span>
                <select
                  className={inputClass}
                  value={couponType}
                  onChange={(e) => setCouponType(e.target.value)}
                >
                  <option value="">بدون تخفیف</option>
                  <option value="percent">درصدی</option>
                  <option value="fixed">مبلغ ثابت</option>
                </select>
              </label>

              {couponType && (
                <>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">
                      {couponType === "percent"
                        ? "درصد تخفیف (۱ تا ۱۰۰)"
                        : "مبلغ تخفیف"}
                    </span>
                    <input
                      className={inputClass}
                      type="number"
                      min={1}
                      max={couponType === "percent" ? 100 : undefined}
                      required
                      value={couponValue}
                      onChange={(e) => setCouponValue(e.target.value)}
                    />
                  </label>

                  <label className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">
                      حداقل مبلغ سفارش
                    </span>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      value={couponMinOrder}
                      onChange={(e) => setCouponMinOrder(e.target.value)}
                    />
                  </label>

                  <label className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">
                      حداکثر مبلغ سفارش
                    </span>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      value={couponMaxOrder}
                      onChange={(e) => setCouponMaxOrder(e.target.value)}
                    />
                  </label>

                  {couponType === "percent" && (
                    <label className="space-y-2 text-sm">
                      <span className="font-medium text-slate-700">
                        سقف مبلغ تخفیف
                      </span>
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        value={couponMaxDiscountAmount}
                        onChange={(e) =>
                          setCouponMaxDiscountAmount(e.target.value)
                        }
                      />
                    </label>
                  )}

                  <label className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">
                      حداکثر تعداد استفاده
                    </span>
                    <input
                      className={inputClass}
                      type="number"
                      min={1}
                      value={couponMaxUses}
                      onChange={(e) => setCouponMaxUses(e.target.value)}
                    />
                  </label>

                  <label className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">
                      اعتبار کوپن (روز)
                    </span>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      value={couponExpiryDays}
                      onChange={(e) => setCouponExpiryDays(e.target.value)}
                    />
                    <span className="block text-xs text-slate-400">
                      صفر یعنی بدون انقضا
                    </span>
                  </label>
                </>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className={buttonClass}
                >
                  {busy ? "در حال ثبت..." : "ثبت قانون جدید"}
                </button>
              </div>
            </form>
          </div>
            </>
  )}
</section>

        {/* Campaigns */}
<section className={panelClass}>
  <button
    type="button"
    onClick={() => setShowCampaigns((prev) => !prev)}
    className="flex w-full items-center justify-between border-b border-slate-100 bg-gradient-to-l from-violet-50/70 to-white p-5 text-right"
  >
    <div>
      <h2 className="text-lg font-bold text-slate-800">
        کمپین‌های مشتریان
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        ساخت کمپین و انتخاب گروه هدف برای ارسال پیام
      </p>
    </div>

    <div className="flex items-center gap-3">
      <span className="rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-700">
        {campaigns.length} کمپین
      </span>
      <span className="text-xl text-slate-500">
        {showCampaigns ? "−" : "+"}
      </span>
    </div>
  </button>

  {showCampaigns && (
    <>


          {/* Campaign List */}
          <div className="space-y-3 p-4 md:p-5">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-violet-100 bg-gradient-to-l from-violet-50/60 to-white p-4"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800">
                    {campaign.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {audienceLabel(campaign.audienceType)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void previewAudience(campaign.id)}
                    className={secondaryButtonClass}
                  >
                    پیش‌نمایش مخاطبان
                  </button>

                  {campaign.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "آیا از شروع ارسال این کمپین مطمئن هستید؟"
                          )
                        ) {
                          void sendCampaign(campaign);
                        }
                      }}
                      className={buttonClass}
                    >
                      تأیید و شروع ارسال
                    </button>
                  )}
                </div>
              </div>
            ))}

            {campaigns.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-400">
                هنوز کمپینی ایجاد نشده است.
              </div>
            )}
          </div>

          {/* Audience Preview */}
          {audienceResult && (
            <div className="mx-4 mb-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4 md:mx-5">
              <h3 className="font-semibold text-slate-800">
                پیش‌نمایش مخاطبان
              </h3>

              <div className="mt-3 flex flex-wrap gap-5 text-sm">
                <p className="text-slate-600">
                  تعداد کل:
                  <strong className="mr-1 text-blue-700">
                    {audienceResult.total}
                  </strong>
                </p>

                <p className="text-slate-600">
                  ارسال پیامک:
                  <strong className="mr-1 text-slate-800">
                    {audienceResult.sendsSms ? "فعال" : "غیرفعال"}
                  </strong>
                </p>
              </div>

              <div className="mt-4 max-h-[500px] overflow-auto rounded-lg border border-blue-100 bg-white">
                <table className="w-full min-w-[650px] text-right text-sm">
                  <thead className="sticky top-0 z-10 bg-blue-50 text-slate-600">
                    <tr>
                      <th className="p-3 text-right">شناسه / نوع</th>
                      <th className="p-3">نام و نام خانوادگی</th>
                      <th className="p-3">شماره تماس</th>
                      <th className="p-3">وضعیت ارسال پیامک</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audienceResult.preview.map((user) => (
                      <tr
                        key={user.id}
                        className="border-t border-slate-100"
                      >
                        <td className="p-3">
  {user.source === "MANUAL" ? "دستی" : user.id}
</td>
                        <td className="p-3">
  {[user.name, user.family].filter(Boolean).join(" ") || "—"}
</td>
                        <td className="p-3">{user.phone || "—"}</td>
                        <td className="p-3">
  <div>
    {user.sendStatus === "SENT"
      ? "پذیرفته‌شده توسط سرویس پیامک"
      : user.sendStatus === "PENDING"
        ? "در انتظار ارسال"
        : user.sendStatus === "FAILED"
          ? "ناموفق"
          : user.sendStatus === "UNKNOWN"
            ? "نتیجه نامشخص"
            : user.sendStatus === "CANCELLED"
              ? "لغوشده"
              : "هنوز در صف نیست"}
  </div>

  {user.sentAt && (
    <div className="mt-1 text-xs text-slate-500">
      {new Date(user.sentAt).toLocaleString("fa-IR")}
    </div>
  )}

  {user.sendError && (
    <div className="mt-1 max-w-xs text-xs text-red-600">
      {user.sendError}
    </div>
  )}
</td>
                      </tr>
                    ))}

                    {audienceResult.preview.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-4 text-center text-slate-400"
                        >
                          مخاطبی برای نمایش وجود ندارد.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Create Campaign */}
          <div className="border-t border-slate-100 bg-slate-50/70 p-5">
            <h3 className="font-bold text-slate-800">
              ایجاد کمپین جدید
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              نام، گروه مخاطبان و متن پیام را مشخص کن.
            </p>

            <form
              onSubmit={handleCreateCampaign}
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">
                  نام کمپین
                </span>
                <input
                  className={inputClass}
                  required
                  maxLength={120}
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="مثلاً بازگشت مشتریان قدیمی"
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">
                  گروه مخاطبان
                </span>
                <select
                  className={inputClass}
                  value={audienceType}
                  onChange={(e) =>
                    setAudienceType(
                      e.target.value as Campaign["audienceType"]
                    )
                  }
                >
                  <option value="ALL_WITH_PHONE">
                    همه کاربران دارای شماره تماس
                  </option>
                  <option value="NO_PURCHASE">
                    کاربران بدون خرید موفق
                  </option>
                  <option value="NOT_PURCHASED_SINCE">
                    بدون خرید از تاریخ مشخص
                  </option>
                </select>
              </label>

              {audienceType === "NOT_PURCHASED_SINCE" && (
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-slate-700">
                    تاریخ شروع
                  </span>
                  <input
                    className={inputClass}
                    type="date"
                    required
                    value={sinceDate}
                    onChange={(e) => setSinceDate(e.target.value)}
                  />
                </label>
              )}


<label className="space-y-2 text-sm sm:col-span-2">
  <span className="font-medium text-slate-700">
    شماره‌های موبایل دستی (اختیاری)
  </span>
  <textarea
    className={inputClass}
    rows={4}
    maxLength={15000}
    value={manualPhones}
    onChange={(e) => setManualPhones(e.target.value)}
    placeholder={"09121234567\n09351234567"}
  />
  <span className="block text-xs text-slate-400">
    هر شماره را در یک خط وارد کنید. شماره‌ها با مخاطبان داخل سایت مقایسه می‌شوند و موارد حذف خواهند شد.
  </span>
</label>


              <label className="space-y-2 text-sm sm:col-span-2">
                <span className="font-medium text-slate-700">
                  متن پیام
                </span>
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={1000}
                  required
                  value={campaignMessage}
                  onChange={(e) => setCampaignMessage(e.target.value)}
                  placeholder="متن پیام کمپین را وارد کن..."
                />
                <span className="block text-xs text-slate-400">
                 نام مشتری: {"{{name}}"} · نام خانوادگی: {"{{family}}"} ·
                </span>
              </label>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className={buttonClass}
                >
                  ایجاد کمپین
                </button>
              </div>
            </form>
          </div>
            </>
  )}
</section>


      </>
    )}
  </main>
);
}
