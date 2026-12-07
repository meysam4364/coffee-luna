"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface ContactContent {
  hero: {
    title: string;
    description: string;
  };

  address: string;

  phones: string[];

  emails: string[];

  workingHours: string[];
}

interface PublicSettings {
  support_phone: string;
  support_email: string;
  contact_address: string;
  shop_name: string;
}


interface PageData {
  id: number;
  title: string;
  slug: string;
  contentJson?: string | null;
  isActive: boolean;
}

function parseContent(
  value: string | null | undefined
): ContactContent {
  if (!value) {
    return {
      hero: {
        title: "تماس با ما",
        description: "",
      },
      address: "",
      phones: [],
      emails: [],
      workingHours: [],
    };
  }

  try {
    return JSON.parse(value);
  } catch {
    return {
      hero: {
        title: "تماس با ما",
        description: "",
      },
      address: "",
      phones: [],
      emails: [],
      workingHours: [],
    };
  }
}

export default function ContactPage() {
  const [page, setPage] =
    useState<PageData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [sent, setSent] =
    useState(false);

    const [settings, setSettings] = useState<PublicSettings>({
  support_phone: "",
  support_email: "",
  contact_address: "",
  shop_name: "",
});


  useEffect(() => {
    async function load() {
      try {
        const [pageData, settingsData] = await Promise.all([
  api.get<PageData>("/pages/slug/contact-us"),
  api.get<PublicSettings>("/settings/public"),
]);

setPage(pageData);
setSettings(settingsData);
        const data =
          await api.get<PageData>(
            "/pages/slug/contact-us"
          );

        setPage(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) {
    return (
      <div className="dk-container py-20 text-center">
        در حال بارگذاری...
      </div>
    );
  }

  if (!page) {
    return (
      <div className="dk-container py-20 text-center">
        صفحه پیدا نشد
      </div>
    );
  }

  const content = parseContent(
    page.contentJson
  );

return (
   <>

  <main
    dir="rtl"
    className="overflow-hidden"
    style={{
      background: "var(--dk-bg)",
      color: "var(--dk-text)",
    }}
  >
    {/* HERO */}
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full opacity-20 blur-3xl"
        style={{
          background: "var(--dk-primary)",
        }}
      />

      <div
        className="pointer-events-none absolute -left-40 top-20 h-[350px] w-[350px] rounded-full opacity-10 blur-3xl"
        style={{
          background: "var(--dk-primary)",
        }}
      />

      <div className="dk-container relative py-20 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          {/* TEXT */}
          <div>
            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold"
              style={{
                borderColor:"color-mix(in srgb, var(--dk-primary) 20%, white)",
                background:"color-mix(in srgb, var(--dk-primary) 5%, white)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:headset"
                width={16}
              />

              <span>{settings.shop_name || "تماس با ما"}</span>
            </div>

            <h1 className="max-w-3xl text-4xl font-black leading-[1.25] tracking-tight md:text-6xl">
              {content.hero.title}
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-9 opacity-65 md:text-lg">
              {content.hero.description}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {content.phones[0] && (
                <a
                  href={`tel:${content.phones[0]}`}
                  className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
                  style={{
                    background: "var(--dk-primary)",
                  }}
                >
                  <Icon
                    icon="fa6-solid:phone"
                    width={15}
                  />

                  تماس با ما
                </a>
              )}

              <a
                href="#contact-form"
                className="inline-flex h-12 items-center gap-2 rounded-xl border px-6 text-sm font-bold transition hover:-translate-y-1"
                style={{
                  borderColor: "var(--dk-border)",
                  background: "var(--dk-card)",
                }}
              >
                <Icon
                  icon="fa6-solid:paper-plane"
                  width={15}
                />

                ارسال پیام
              </a>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative hidden lg:block">
            <div
              className="relative mx-auto aspect-square max-w-[430px] rounded-[40px] p-8 my-8"
              style={{
                background:"linear-gradient(145deg, #ffffff, color-mix(in srgb, var(--dk-primary) 5%, white))",
                borderColor:"1px solid color-mix(in srgb, var(--dk-primary) 20%, white)",
                boxShadow: "0 30px 80px color-mix(in srgb, var(--dk-primary) 12%, transparent)",
              }}
            >
              <div
                className="absolute -right-5 -top-5 flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-xl"
                style={{
                  background: "var(--dk-primary)",
                }}
              >
                <Icon
                  icon="fa6-solid:headset"
                  width={30}
                />
              </div>

              <div className="flex h-full flex-col items-center justify-center">
                <div
                  className="mb-7 flex h-28 w-28 items-center justify-center rounded-[32px]"
                  style={{
                    background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                    color: "var(--dk-primary)",
                  }}
                >
                  <Icon
                    icon="fa6-solid:comments"
                    width={55}
                  />
                </div>

                <div className="text-center">
                  <div className="text-2xl font-black">
                    همیشه در کنار شما
                  </div>

                  <div className="mt-3 text-sm leading-7 opacity-50">
                    سوالی دارید؟ تیم ما آماده پاسخگویی به شماست.
                  </div>
                </div>
              </div>

              {/* FLOATING CARD */}
              <div
                className="absolute -bottom-4 -left-5 flex items-center gap-3 rounded-2xl border px-5 py-4 shadow-xl"
                style={{
                  background: "var(--dk-card)",
                  borderColor: "var(--dk-border)",
                }}
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                    color: "var(--dk-primary)",
                  }}
                >
                  <Icon
                    icon="fa6-solid:clock"
                    width={17}
                  />
                </div>

                <div>
                  <div className="text-xs font-bold">
                    پاسخگویی
                  </div>

                  <div className="mt-1 text-[10px] opacity-50">
                    در ساعات کاری
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* CONTACT CARDS */}
    <section className="relative py-10 md:py-14">
      <div className="dk-container">
        <div className="mb-10 text-center">
          <span
            className="text-sm font-bold"
            style={{
              color: "var(--dk-primary)",
            }}
          >
            راه‌های ارتباطی
          </span>

          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            چطور با ما در ارتباط باشید؟
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 opacity-55">
            از هر روشی که برایتان راحت‌تر است با ما در تماس باشید.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* ADDRESS */}
          <div
            className="group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
            style={{
              background: "var(--dk-card)",
              borderColor: "var(--dk-border)",
            }}
          >
            <div
              className="absolute -left-8 -top-8 h-24 w-24 rounded-full opacity-10 blur-2xl"
              style={{
                background: "var(--dk-primary)",
              }}
            />

            <div
              className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:location-dot"
                width={22}
              />
            </div>

            <h3 className="text-lg font-black">
              آدرس
            </h3>

            <p className="mt-3 text-sm leading-8 opacity-60">
              {content.address || "آدرس فروشگاه ثبت نشده است."}
            </p>
          </div>

          {/* PHONE */}
          <div
            className="group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
            style={{
              background: "var(--dk-card)",
              borderColor: "var(--dk-border)",
            }}
          >
            <div
              className="absolute -left-8 -top-8 h-24 w-24 rounded-full opacity-10 blur-2xl"
              style={{
                background: "var(--dk-primary)",
              }}
            />

            <div
              className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:phone"
                width={22}
              />
            </div>

            <h3 className="text-lg font-black">
              تلفن
            </h3>

            <div className="mt-3 space-y-2">
              {content.phones.length > 0 ? (
                content.phones.map((phone, index) => (
                  <a
                    key={index}
                    href={`tel:${phone}`}
                    className="block text-sm font-medium opacity-60 transition hover:opacity-100"
                    style={{
                      color: "var(--dk-text)",
                    }}
                  >
                    {phone}
                  </a>
                ))
              ) : (
                <p className="text-sm opacity-50">
                  شماره‌ای ثبت نشده است.
                </p>
              )}
            </div>
          </div>

          {/* EMAIL */}
          <div
            className="group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
            style={{
              background: "var(--dk-card)",
              borderColor: "var(--dk-border)",
            }}
          >
            <div
              className="absolute -left-8 -top-8 h-24 w-24 rounded-full opacity-10 blur-2xl"
              style={{
                background: "var(--dk-primary)",
              }}
            />

            <div
              className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:envelope"
                width={22}
              />
            </div>

            <h3 className="text-lg font-black">
              ایمیل
            </h3>

            <div className="mt-3 space-y-2">
              {content.emails.length > 0 ? (
                content.emails.map((email, index) => (
                  <a
                    key={index}
                    href={`mailto:${email}`}
                    className="block break-all text-sm font-medium opacity-60 transition hover:opacity-100"
                    style={{
                      color: "var(--dk-text)",
                    }}
                  >
                    {email}
                  </a>
                ))
              ) : (
                <p className="text-sm opacity-50">
                  ایمیلی ثبت نشده است.
                </p>
              )}
            </div>
          </div>

          {/* WORKING HOURS */}
          <div
            className="group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
            style={{
              background: "var(--dk-card)",
              borderColor: "var(--dk-border)",
            }}
          >
            <div
              className="absolute -left-8 -top-8 h-24 w-24 rounded-full opacity-10 blur-2xl"
              style={{
                background: "var(--dk-primary)",
              }}
            />

            <div
              className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background:"color-mix(in srgb, var(--dk-primary) 12%, white)",
                color: "var(--dk-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:clock"
                width={22}
              />
            </div>

            <h3 className="text-lg font-black">
              ساعات کاری
            </h3>

            <div className="mt-3 space-y-2">
              {content.workingHours.length > 0 ? (
                content.workingHours.map((hour, index) => (
                  <p
                    key={index}
                    className="text-sm leading-7 opacity-60"
                  >
                    {hour}
                  </p>
                ))
              ) : (
                <p className="text-sm opacity-50">
                  ساعات کاری ثبت نشده است.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* FORM */}
    <section
      id="contact-form"
      className="pb-20 pt-10 md:pt-16"
    >
      <div className="dk-container">
        <div className="grid gap-8 lg:grid-cols-[.75fr_1.25fr]">
          {/* SIDE INFO */}
          <div
            className="relative overflow-hidden rounded-[32px] p-8 md:p-10"
            style={{
  background: "linear-gradient(145deg, var(--dk-primary), color-mix(in srgb, var(--dk-primary) 75%, black))",
  color: "#ffffff",
}}
          >
            <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/10" />

            <div className="relative">
              <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                <Icon
                  icon="fa6-solid:paper-plane"
                  width={23}
                />
              </div>

              <h2 className="text-3xl font-black leading-[1.4]">
                حرفی برای گفتن دارید؟
              </h2>

              <p className="mt-5 text-sm leading-8 text-white/70">
                اگر سوالی دارید، پیشنهادی دارید یا برای خرید به راهنمایی
                نیاز دارید، پیام خودتان را برای ما ارسال کنید.
              </p>

              <div className="mt-10 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    <Icon
                      icon="fa6-solid:shield-halved"
                      width={16}
                    />
                  </div>

                  <span className="text-sm text-white/75">
                    اطلاعات شما نزد ما محفوظ می‌ماند.
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    <Icon
                      icon="fa6-solid:headset"
                      width={16}
                    />
                  </div>

                  <span className="text-sm text-white/75">
                    تیم پشتیبانی آماده پاسخگویی است.
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                    <Icon
                      icon="fa6-solid:clock"
                      width={16}
                    />
                  </div>

                  <span className="text-sm text-white/75">
                    پاسخگویی در ساعات کاری انجام می‌شود.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* FORM CARD */}
          <div
            className="rounded-[32px] border p-7 md:p-10"
            style={{
              background: "var(--dk-card)",
              borderColor: "var(--dk-border)",
            }}
          >
            <div className="mb-8">
              <div
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  background: "color-mix(in srgb, var(--dk-primary) 12%, white)",
color: "var(--dk-primary)",
                }}
              >
                <Icon
                  icon="fa6-solid:message"
                  width={19}
                />
              </div>

              <h2 className="text-2xl font-black">
                برای ما پیام بفرستید
              </h2>

              <p className="mt-2 text-sm leading-7 opacity-55">
                فرم زیر را تکمیل کنید تا کارشناسان ما با شما تماس بگیرند.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();

                setSent(true);

                setTimeout(() => {
                  setSent(false);
                }, 4000);

                e.currentTarget.reset();
              }}
              className="space-y-5"
            >
              <div className="grid gap-5 md:grid-cols-2">
                <div className="v-input">
                  <label>
                    نام
                  </label>

                  <input
                    required
                    name="name"
                    placeholder="نام و نام خانوادگی"
                  />
                </div>

                <div className="v-input">
                  <label>
                    ایمیل
                  </label>

                  <input
                    required
                    type="email"
                    name="email"
                    placeholder="example@email.com"
                  />
                </div>
              </div>

              <div className="v-input">
                <label>
                  موضوع
                </label>

                <input
                  required
                  name="subject"
                  placeholder="موضوع پیام"
                />
              </div>

              <div className="v-input">
                <label>
                  پیام
                </label>

                <textarea
                  required
                  name="message"
                  rows={7}
                  placeholder="پیام خود را بنویسید..."
                />
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-6 opacity-45">
                  لطفاً اطلاعات تماس خود را با دقت وارد کنید.
                </p>

                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
                  style={{
                    background: "var(--dk-primary)",
                  }}
                >
                  <Icon
                    icon="fa6-solid:paper-plane"
                    width={15}
                  />

                  ارسال پیام
                </button>
              </div>

              {sent && (
                <div
                  className="flex items-center gap-3 rounded-2xl border p-4"
                  style={{
  borderColor: "#bbf7d0",
  background: "#f0fdf4",
  color: "#16a34a",
}}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-500/10">
                    <Icon
                      icon="fa6-solid:check"
                      width={15}
                    />
                  </div>

                  <div>
                    <div className="text-sm font-bold">
                      پیام با موفقیت ثبت شد
                    </div>

                    <div className="mt-1 text-xs opacity-70">
                      درخواست شما دریافت شد و در اولین فرصت بررسی می‌شود.
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  </main>

  </>
);
}

function ContactCard({
  icon,
  title,
  value,
}: {
  icon: string;
  title: string;
  value: string;
}) {
return (
  <div
    className="group relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
    style={{
      background: "var(--dk-card)",
      borderColor: "var(--dk-border)",
    }}
  >
    {/* Decorative glow */}
    <div
      className="pointer-events-none absolute -left-10 -top-10 h-28 w-28 rounded-full opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-20"
      style={{
        background: "var(--dk-primary)",
      }}
    />

    {/* Icon */}
    <div
      className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
      style={{
        background:
          "color-mix(in srgb, var(--dk-primary) 10%, transparent)",
        color: "var(--dk-primary)",
      }}
    >
      <Icon
        icon={icon}
        width={22}
      />
    </div>

    {/* Title */}
    <h3 className="relative text-lg font-black">
      {title}
    </h3>

    {/* Value */}
    <p className="relative mt-3 text-sm leading-8 opacity-60">
      {value || "ثبت نشده"}
    </p>

    {/* Bottom accent */}
    <div
      className="mt-6 h-1 w-8 rounded-full transition-all duration-300 group-hover:w-16"
      style={{
        background: "var(--dk-primary)",
      }}
    />
  </div>
);
}