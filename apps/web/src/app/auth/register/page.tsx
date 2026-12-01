"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import { provinces } from "@/lib/iran-provinces";

export default function RegisterPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    name: "",
    family: "",
    email: "",
    phone: "",
    password: "",
    addressTitle: "خانه",
    receiverName: "",
    province: "",
    city: "",
    postalCode: "",
    addressText: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);

  useEffect(() => {
    api
      .get<Record<string, string>>("/settings/public")
      .then(setSettings)
      .catch(() => {});
  }, []);

  useEffect(() => {
  if (otpTimer <= 0) return;

  const timer = setTimeout(() => {
    setOtpTimer((prev) => prev - 1);
  }, 1000);

  return () => clearTimeout(timer);
}, [otpTimer]);

  const addressRequired =
    settings.register_address_required === "true";

  const postalcodeRequired =
    settings.register_postalcode_required === "true";

  const selectedProvinceCities = form.province
    ? provinces.find((p) => p.name === form.province)?.cities || []
    : [];

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getPhoneErrorMessage = (err: any) => {
  const messages = [
    err?.response?.message,
    err?.response?.data?.message,
    err?.message,
  ].flat();

  const hasPhoneError = messages.some(
    (message) =>
      typeof message === "string" &&
      message.toLowerCase().includes("phone must match")
  );

  if (hasPhoneError) {
    return "شماره موبایل وارد شده معتبر نیست. لطفاً شماره‌ای مانند 09123456789 وارد کنید.";
  }

  return messages.find(
    (message) => typeof message === "string" && message.trim()
  ) || "خطایی رخ داده است. لطفاً دوباره تلاش کنید.";
};

  const handleRequestOtp = async () => {
  setLoading(true);
  setError("");

  try {
    await api.post("/otp/request-register", {
      phone: form.phone,
    });

    setOtpSent(true);
    setOtpTimer(120);
  } catch (err: any) {
  setError(getPhoneErrorMessage(err));
} finally {
  setLoading(false);
}
};

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
if (!otpSent) {
  await handleRequestOtp();
  return;
}
    setLoading(true);
    setError("");

    try {
      const payload: any = {
  name: form.name,
  family: form.family,
  phone: form.phone,
  code: otpCode,
  ...(form.email.trim() ? { email: form.email.trim() } : {}),
};

      if (addressRequired) {
        payload.receiverName =
          form.receiverName ||
          `${form.name} ${form.family}`.trim();

        payload.addressTitle = form.addressTitle;
        payload.province = form.province;
        payload.city = form.city;
        payload.postalCode = form.postalCode;
        payload.addressText = form.addressText;
      }

      const response = await api.post<{
        token: string;
        user: any;
      }>("/auth/register", payload);

      // اگر API توکن و کاربر را برمی‌گرداند،
      // برای Header ذخیره‌شان می‌کنیم.
      if (response?.token) {
        localStorage.setItem("web_token", response.token);
      }

      if (response?.user) {
        localStorage.setItem(
          "web_user",
          JSON.stringify(response.user),
        );
      }

      window.dispatchEvent(new Event("auth:change"));

      window.location.href = "/";
    } catch (err: any) {
  setError(getPhoneErrorMessage(err));
} finally {
  setLoading(false);
}
  };

  return (
    <>


      <main
        dir="rtl"
        className="min-h-[calc(100vh-140px)] bg-[var(--dk-bg)] py-6 sm:py-10 lg:py-14"
      >
        <div className="dk-container">
          <div className="mx-auto w-full max-w-2xl">
            {/* Header */}
            <div className="mb-5 text-center sm:mb-7">
              <div
                className="
                  mx-auto mb-4 flex h-14 w-14
                  items-center justify-center
                  rounded-2xl
                  bg-white
                  shadow-sm
                  sm:h-16 sm:w-16
                "
              >
                <svg
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  style={{
                    color: "var(--dk-primary)",
                  }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M15 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a7 7 0 0114 0M19 8v6m3-3h-6"
                  />
                </svg>
              </div>

              <h1 className="text-xl font-extrabold text-[var(--dk-text)] sm:text-2xl">
                ایجاد حساب کاربری
              </h1>

              <p className="mt-2 text-xs text-[var(--dk-text-light)] sm:text-sm">
                اطلاعات خود را وارد کنید تا حساب کاربری شما ایجاد شود.
              </p>
            </div>

            {/* Card */}
            <div
              className="
                overflow-hidden rounded-2xl
                border border-[var(--dk-border)]
                bg-white
                shadow-sm
                sm:rounded-3xl
              "
            >
              <div className="p-4 sm:p-6 lg:p-8">
                <form
                  onSubmit={handleRegister}
                  className="space-y-6"
                >
                  {/* Error */}
                  {error && (
                    <div
                      className="
                        flex items-start gap-3
                        rounded-xl
                        border border-red-100
                        bg-red-50
                        px-4 py-3
                        text-sm text-red-600
                      "
                    >
                      <svg
                        className="mt-0.5 h-5 w-5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                        />
                      </svg>

                      <span>{error}</span>
                    </div>
                  )}

                  {/* اطلاعات حساب */}
                  <section>
                    <div className="mb-4 flex items-center gap-3">
                      <div
                        className="
                          flex h-9 w-9 shrink-0
                          items-center justify-center
                          rounded-xl
                          bg-[var(--dk-primary)]/10
                        "
                      >
                        <svg
                          className="h-5 w-5"
                          style={{
                            color: "var(--dk-primary)",
                          }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0"
                          />
                        </svg>
                      </div>

                      <div>
                        <h2 className="text-sm font-bold text-[var(--dk-text)]">
                          اطلاعات حساب
                        </h2>

                        <p className="mt-0.5 text-[11px] text-[var(--dk-text-light)]">
                          اطلاعات اصلی حساب کاربری
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* نام */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
                          نام
                          <span className="mr-1 text-red-500">*</span>
                        </label>

                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) =>
                            updateField("name", e.target.value)
                          }

                          autoComplete="given-name"
                          className="
                            h-11 w-full rounded-xl
                            border border-[var(--dk-border)]
                            bg-[var(--dk-bg)]
                            px-3.5
                            text-sm text-[var(--dk-text)]
                            outline-none
                            transition-all
                            placeholder:text-[var(--dk-text-light)]
                            focus:border-[var(--dk-primary)]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-[var(--dk-primary)]/10
                          "
                        />
                      </div>

                      {/* نام خانوادگی */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
                          نام خانوادگی
                          <span className="mr-1 text-red-500">*</span>
                        </label>

                        <input
                          type="text"
                          required
                          value={form.family}
                          onChange={(e) =>
                            updateField("family", e.target.value)
                          }

                          autoComplete="family-name"
                          className="
                            h-11 w-full rounded-xl
                            border border-[var(--dk-border)]
                            bg-[var(--dk-bg)]
                            px-3.5
                            text-sm text-[var(--dk-text)]
                            outline-none
                            transition-all
                            placeholder:text-[var(--dk-text-light)]
                            focus:border-[var(--dk-primary)]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-[var(--dk-primary)]/10
                          "
                        />
                      </div>

                      {/* ایمیل
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
                          ایمیل

                        </label>

                        <input
                          type="email"

                          value={form.email}
                          onChange={(e) =>
                            updateField("email", e.target.value)
                          }
                          placeholder="example@email.com"
                          autoComplete="email"
                          dir="ltr"
                          className="
                            h-11 w-full rounded-xl
                            border border-[var(--dk-border)]
                            bg-[var(--dk-bg)]
                            px-3.5
                            text-left
                            text-sm text-[var(--dk-text)]
                            outline-none
                            transition-all
                            placeholder:text-[var(--dk-text-light)]
                            focus:border-[var(--dk-primary)]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-[var(--dk-primary)]/10
                          "
                        />
                      </div> */}

                      {/* موبایل */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
                          شماره موبایل
                          <span className="mr-1 text-red-500">*</span>
                        </label>

                        <input
                          type="tel"
                          required
                          disabled={otpSent}
                          value={form.phone}
                          onChange={(e) =>
                            updateField("phone", e.target.value)
                          }
                          placeholder="09123456789"
                          autoComplete="tel"
                          dir="ltr"
                          inputMode="tel"
                          className="
                            h-11 w-full rounded-xl
                            border border-[var(--dk-border)]
                            bg-[var(--dk-bg)]
                            px-3.5
                            text-left
                            text-sm text-[var(--dk-text)]
                            outline-none
                            transition-all
                            placeholder:text-[var(--dk-text-light)]
                            focus:border-[var(--dk-primary)]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-[var(--dk-primary)]/10
                          "
                        />

                        <p className="mt-1.5 text-[10px] text-[var(--dk-text-light)]">
                          شماره موبایل برای تکمیل ثبت‌نام الزامی است.
                        </p>
                      </div>

                      {/* رمز
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
                          رمز عبور
                          <span className="mr-1 text-red-500">*</span>
                        </label>

                        <input
                          type="password"
                          required
                          value={form.password}
                          onChange={(e) =>
                            updateField("password", e.target.value)
                          }
                          placeholder="رمز عبور خود را وارد کنید"
                          autoComplete="new-password"
                          dir="ltr"
                          className="
                            h-11 w-full rounded-xl
                            border border-[var(--dk-border)]
                            bg-[var(--dk-bg)]
                            px-3.5
                            text-left
                            text-sm text-[var(--dk-text)]
                            outline-none
                            transition-all
                            placeholder:text-[var(--dk-text-light)]
                            focus:border-[var(--dk-primary)]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-[var(--dk-primary)]/10
                          "
                        />
                      </div> */}
                    </div>
                  </section>

                  {/* Address */}
                  {addressRequired && (
                    <>
                      <div className="h-px bg-[var(--dk-border)]" />

                      <section>
                        <div className="mb-4 flex items-center gap-3">
                          <div
                            className="
                              flex h-9 w-9 shrink-0
                              items-center justify-center
                              rounded-xl
                              bg-emerald-500/10
                            "
                          >
                            <svg
                              className="h-5 w-5 text-emerald-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.8}
                                d="M12 21s7-5.25 7-11a7 7 0 10-14 0c0 5.75 7 11 7 11z"
                              />

                              <circle
                                cx="12"
                                cy="10"
                                r="2.5"
                                strokeWidth={1.8}
                              />
                            </svg>
                          </div>

                          <div>
                            <h2 className="text-sm font-bold text-[var(--dk-text)]">
                              آدرس تحویل
                            </h2>

                            <p className="mt-0.5 text-[11px] text-[var(--dk-text-light)]">
                              اطلاعات آدرس برای ارسال سفارش‌ها
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {/* عنوان و گیرنده */}
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold">
                                عنوان آدرس
                              </label>

                              <select
                                value={form.addressTitle}
                                onChange={(e) =>
                                  updateField(
                                    "addressTitle",
                                    e.target.value,
                                  )
                                }
                                className="
                                  h-11 w-full rounded-xl
                                  border border-[var(--dk-border)]
                                  bg-[var(--dk-bg)]
                                  px-3.5
                                  text-sm
                                  outline-none
                                  transition-all
                                  focus:border-[var(--dk-primary)]
                                  focus:bg-white
                                  focus:ring-4
                                  focus:ring-[var(--dk-primary)]/10
                                "
                              >
                                <option value="خانه">
                                  خانه
                                </option>
                                <option value="محل کار">
                                  محل کار
                                </option>
                                <option value="سایر">
                                  سایر
                                </option>
                              </select>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold">
                                نام دریافت‌کننده
                                <span className="mr-1 text-red-500">
                                  *
                                </span>
                              </label>

                              <input
                                type="text"
                                required
                                value={
                                  form.receiverName ||
                                  `${form.name} ${form.family}`.trim()
                                }
                                onChange={(e) =>
                                  updateField(
                                    "receiverName",
                                    e.target.value,
                                  )
                                }
                                placeholder="نام دریافت‌کننده"
                                className="
                                  h-11 w-full rounded-xl
                                  border border-[var(--dk-border)]
                                  bg-[var(--dk-bg)]
                                  px-3.5
                                  text-sm
                                  outline-none
                                  transition-all
                                  placeholder:text-[var(--dk-text-light)]
                                  focus:border-[var(--dk-primary)]
                                  focus:bg-white
                                  focus:ring-4
                                  focus:ring-[var(--dk-primary)]/10
                                "
                              />
                            </div>
                          </div>

                          {/* استان و شهر */}
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold">
                                استان
                                <span className="mr-1 text-red-500">
                                  *
                                </span>
                              </label>

                              <select
                                required
                                value={form.province}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    province: e.target.value,
                                    city: "",
                                  }))
                                }
                                className="
                                  h-11 w-full rounded-xl
                                  border border-[var(--dk-border)]
                                  bg-[var(--dk-bg)]
                                  px-3.5
                                  text-sm
                                  outline-none
                                  transition-all
                                  focus:border-[var(--dk-primary)]
                                  focus:bg-white
                                  focus:ring-4
                                  focus:ring-[var(--dk-primary)]/10
                                "
                              >
                                <option value="">
                                  انتخاب استان
                                </option>

                                {provinces.map((p) => (
                                  <option
                                    key={p.id}
                                    value={p.name}
                                  >
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold">
                                شهر
                                <span className="mr-1 text-red-500">
                                  *
                                </span>
                              </label>

                              <select
                                required
                                value={form.city}
                                onChange={(e) =>
                                  updateField(
                                    "city",
                                    e.target.value,
                                  )
                                }
                                disabled={!form.province}
                                className="
                                  h-11 w-full rounded-xl
                                  border border-[var(--dk-border)]
                                  bg-[var(--dk-bg)]
                                  px-3.5
                                  text-sm
                                  outline-none
                                  transition-all
                                  disabled:cursor-not-allowed
                                  disabled:opacity-50
                                  focus:border-[var(--dk-primary)]
                                  focus:bg-white
                                  focus:ring-4
                                  focus:ring-[var(--dk-primary)]/10
                                "
                              >
                                <option value="">
                                  انتخاب شهر
                                </option>

                                {selectedProvinceCities.map(
                                  (city) => (
                                    <option
                                      key={city}
                                      value={city}
                                    >
                                      {city}
                                    </option>
                                  ),
                                )}
                              </select>
                            </div>
                          </div>

                          {/* کد پستی */}
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold">
                              کد پستی
                              {postalcodeRequired && (
                                <span className="mr-1 text-red-500">
                                  *
                                </span>
                              )}
                            </label>

                            <input
                              type="text"
                              required={postalcodeRequired}
                              value={form.postalCode}
                              onChange={(e) =>
                                updateField(
                                  "postalCode",
                                  e.target.value,
                                )
                              }
                              placeholder="۱۰ رقم کد پستی"
                              inputMode="numeric"
                              dir="ltr"
                              className="
                                h-11 w-full rounded-xl
                                border border-[var(--dk-border)]
                                bg-[var(--dk-bg)]
                                px-3.5
                                text-left
                                text-sm
                                outline-none
                                transition-all
                                placeholder:text-[var(--dk-text-light)]
                                focus:border-[var(--dk-primary)]
                                focus:bg-white
                                focus:ring-4
                                focus:ring-[var(--dk-primary)]/10
                              "
                            />
                          </div>

                          {/* آدرس کامل */}
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold">
                              آدرس کامل
                              <span className="mr-1 text-red-500">
                                *
                              </span>
                            </label>

                            <textarea
                              required
                              value={form.addressText}
                              onChange={(e) =>
                                updateField(
                                  "addressText",
                                  e.target.value,
                                )
                              }
                              placeholder="خیابان، کوچه، پلاک، واحد و..."
                              rows={4}
                              className="
                                w-full resize-none rounded-xl
                                border border-[var(--dk-border)]
                                bg-[var(--dk-bg)]
                                px-3.5 py-3
                                text-sm
                                outline-none
                                transition-all
                                placeholder:text-[var(--dk-text-light)]
                                focus:border-[var(--dk-primary)]
                                focus:bg-white
                                focus:ring-4
                                focus:ring-[var(--dk-primary)]/10
                              "
                            />
                          </div>
                        </div>
                      </section>
                    </>
                  )}

                  {otpSent && (
  <div>
    <label className="mb-1.5 block text-xs font-semibold text-[var(--dk-text)]">
      کد تأیید پیامک‌شده
    </label>

    <input
      type="text"
      required
      maxLength={6}
      value={otpCode}
      onChange={(e) =>
        setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
      }
      placeholder="کد ۶ رقمی"
      inputMode="numeric"
      dir="ltr"
      className="h-11 w-full rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] px-3.5 text-center text-lg tracking-widest outline-none focus:border-[var(--dk-primary)]"
    />

    <p className="mt-2 text-xs text-[var(--dk-text-light)]">
      {otpTimer > 0
        ? `زمان باقی‌مانده: ${Math.floor(otpTimer / 60)}:${String(otpTimer % 60).padStart(2, "0")}`
        : "کد منقضی شده است؛ درخواست ارسال مجدد بدهید."}
        {otpTimer <= 0 && (
  <button
    type="button"
    onClick={handleRequestOtp}
    disabled={loading}
    className="mt-3 text-xs font-bold text-[var(--dk-primary)] disabled:opacity-50"
  >
    ارسال مجدد کد
  </button>
)}
    </p>
  </div>
)}

                  {/* Submit */}
                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="
                        flex h-12 w-full
                        items-center justify-center
                        rounded-xl
                        bg-[var(--dk-primary)]
                        px-5
                        text-sm font-bold text-white
                        shadow-sm
                        transition-all
                        hover:-translate-y-0.5
                        hover:shadow-md
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                        disabled:hover:translate-y-0
                      "
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <span
                            className="
                              h-4 w-4 animate-spin
                              rounded-full
                              border-2 border-white/40
                              border-t-white
                            "
                          />
                          در حال ثبت‌نام...
                        </span>
                      ) : otpSent ? (
  "تأیید کد و ایجاد حساب"
) : (
  "دریافت کد تأیید"
)}
                    </button>
                  </div>
                </form>
              </div>

              {/* Login footer */}
              <div className="border-t border-[var(--dk-border)] bg-[var(--dk-bg)] px-4 py-4 text-center sm:px-6">
                <p className="text-xs text-[var(--dk-text-light)] sm:text-sm">
                  قبلاً حساب کاربری دارید؟
                  <Link
                    href="/auth/login"
                    className="mr-1.5 font-bold"
                    style={{
                      color: "var(--dk-primary)",
                    }}
                  >
                    ورود به حساب
                  </Link>
                </p>
              </div>
            </div>

            {/* Bottom hint */}
            <p className="mt-4 text-center text-[10px] leading-5 text-[var(--dk-text-light)] sm:text-xs">
              با ایجاد حساب کاربری، می‌توانید سفارش‌های خود را
              مدیریت و پیگیری کنید.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}