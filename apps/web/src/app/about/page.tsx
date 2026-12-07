"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
interface WhyItem {
  title: string;
  description: string;
  icon: string;
}

interface StatItem {
  value: string;
  label: string;
}

interface TeamItem {
  name: string;
  role: string;
  image: string;
}

interface AboutContent {
  hero: {
    title: string;
    description: string;
  };

  whyUs: WhyItem[];

  stats: StatItem[];

  team: TeamItem[];
}

interface PageData {
  id: number;
  title: string;
  slug: string;
  contentJson?: string | null;
  isActive: boolean;
}

function parseContent(value: string | null | undefined): AboutContent {
  if (!value) {
    return {
      hero: {
        title: "درباره ما",
        description: "",
      },
      whyUs: [],
      stats: [],
      team: [],
    };
  }

  try {
    return JSON.parse(value);
  } catch {
    return {
      hero: {
        title: "درباره ما",
        description: "",
      },
      whyUs: [],
      stats: [],
      team: [],
    };
  }
}

export default function AboutPage() {
  const [page, setPage] = useState<PageData | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.get<PageData>("/pages/slug/about-us");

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
      <div className="dk-container py-20 text-center">در حال بارگذاری...</div>
    );
  }

  if (!page) {
    return <div className="dk-container py-20 text-center">صفحه پیدا نشد</div>;
  }

  const content = parseContent(page.contentJson);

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
        {/* =====================================================
        HERO
    ====================================================== */}

        <section className="relative overflow-hidden">
          {/* Decorative background */}
          <div
            className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full opacity-20 blur-3xl"
            style={{
              background: "var(--dk-primary)",
            }}
          />

          <div
            className="pointer-events-none absolute -left-40 top-32 h-[350px] w-[350px] rounded-full opacity-10 blur-3xl"
            style={{
              background: "var(--dk-primary)",
            }}
          />

          <div className="dk-container relative py-20 md:py-28">
            <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
              {/* Text */}

              <div>
                <div
                  className="mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
                  style={{
                    borderColor:
                      "color-mix(in srgb, var(--dk-primary) 20%, white)",
                    background:
                      "color-mix(in srgb, var(--dk-primary) 5%, white)",
                    color: "var(--dk-primary)",
                  }}
                >
                  <Icon icon="fa6-solid:building" width={16} />

                  <span>درباره فروشگاه ما</span>
                </div>

                <h1 className="max-w-3xl text-4xl font-black leading-[1.25] tracking-tight md:text-6xl">
                  {content.hero.title}
                </h1>

                <p className="mt-7 max-w-2xl text-base leading-9 opacity-65 md:text-lg">
                  {content.hero.description}
                </p>

                <div className="mt-9 flex flex-wrap gap-3">
                  <a
                    href="/products"
                    className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
                    style={{
                      background: "var(--dk-primary)",
                    }}
                  >
                    <span>مشاهده محصولات</span>

                    <Icon icon="fa6-solid:arrow-left" width={14} />
                  </a>

                  <a
                    href="/contact"
                    className="inline-flex h-12 items-center gap-2 rounded-xl border px-6 text-sm font-bold transition hover:-translate-y-0.5"
                    style={{
                      borderColor: "var(--dk-border)",
                      background: "var(--dk-card)",
                    }}
                  >
                    <Icon icon="fa6-solid:phone" width={14} />

                    <span>ارتباط با ما</span>
                  </a>
                </div>
              </div>

              {/* Visual */}

              <div className="relative hidden lg:block">
                <div
                  className="relative mx-auto aspect-square max-w-[430px] rounded-[40px] p-8 my-8"
                 style={{
  background: "linear-gradient(145deg, #ffffff, color-mix(in srgb, var(--dk-primary) 5%, white))",
  border: "1px solid color-mix(in srgb, var(--dk-primary) 20%, white)",
  boxShadow: "0 30px 80px color-mix(in srgb, var(--dk-primary) 12%, transparent)",
}}
                >
                  <div
                    className="absolute -right-5 -top-5 flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-xl"
                    style={{
                      background: "var(--dk-primary)",
                    }}
                  >
                    <Icon icon="fa6-solid:store" width={30} />
                  </div>

                  <div className="flex h-full flex-col items-center justify-center">
                    <div
                      className="mb-6 flex h-28 w-28 items-center justify-center rounded-[32px]"
                      style={{
                        background:
                          "color-mix(in srgb, var(--dk-primary) 12%, white)",
                        color: "var(--dk-primary)",
                      }}
                    >
                      <Icon icon="fa6-solid:shop" width={58} />
                    </div>

                    <div className="text-center">
                      <div className="text-2xl font-black"></div>

                      <div className="mt-2 text-sm opacity-50">
                        تجربه‌ای متفاوت در خرید آنلاین
                      </div>
                    </div>
                  </div>

                  <div
                    className="absolute -bottom-5 -left-5 flex items-center gap-3 rounded-2xl border px-5 py-4 shadow-xl"
                    style={{
                      background: "var(--dk-card)",
                      borderColor: "var(--dk-border)",
                    }}
                  >
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{
                        background:
                          "color-mix(in srgb, var(--dk-primary) 12%, white)",
                        color: "var(--dk-primary)",
                      }}
                    >
                      <Icon icon="fa6-solid:shield-halved" width={18} />
                    </div>

                    <div>
                      <div className="text-xs font-bold">خرید مطمئن</div>

                      <div className="mt-1 text-[10px] opacity-50">
                        همراه شما هستیم
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
        WHY US
    ====================================================== */}

        {content.whyUs.length > 0 && (
          <section className="relative py-20">
            <div className="dk-container">
              <div className="mx-auto mb-12 max-w-2xl text-center">
                <span
                  className="text-sm font-bold"
                  style={{
                    color: "var(--dk-primary)",
                  }}
                ></span>

                <h2 className="mt-3 text-3xl font-black md:text-4xl">
                  چیزی فراتر از یک فروشگاه
                </h2>

                <p className="mt-4 text-sm leading-8 opacity-55 md:text-base">
                  ما تلاش می‌کنیم تجربه خریدی ساده، مطمئن و لذت‌بخش برای شما
                  ایجاد کنیم.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {content.whyUs.map((item, index) => (
                  <div
                    key={index}
                    className="group relative overflow-hidden rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
                    style={{
                      background: "var(--dk-card)",
                      borderColor: "var(--dk-border)",
                    }}
                  >
                    {/* Number */}

                    <div className="absolute left-6 top-5 text-5xl font-black opacity-[0.04]">
                      0{index + 1}
                    </div>

                    <div
                      className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
                      style={{
                        background: "color-mix(in srgb, var(--dk-primary) 12%, white)",
color: "var(--dk-primary)",
                      }}
                    >
                      <Icon icon={item.icon || "fa6-solid:star"} width={26} />
                    </div>

                    <h3 className="text-xl font-black">{item.title}</h3>

                    <p className="mt-4 text-sm leading-8 opacity-60">
                      {item.description}
                    </p>

                    <div
                      className="mt-7 h-1 w-10 rounded-full transition-all duration-300 group-hover:w-20"
                      style={{
                        background: "var(--dk-primary)",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* =====================================================
        STATS
    ====================================================== */}

        {content.stats.length > 0 && (
          <section className="py-8">
            <div className="dk-container">
              <div
                className="relative overflow-hidden rounded-[32px] px-5 py-10 md:px-10"
                style={{
                  background: "linear-gradient(135deg, var(--dk-primary) 0%, color-mix(in srgb, var(--dk-primary) 75%, black) 100%)",
color: "#ffffff",
                }}
              >
                {/* Decorative circles */}

                <div
  className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full"
  style={{
    backgroundColor: "rgba(255,255,255,0.10)",
  }}
/>

                <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-white/5" />

                <div className="relative grid divide-y divide-white/15 md:grid-cols-4 md:divide-x md:divide-y-0">
                  {content.stats.map((item, index) => (
                    <div key={index} className="px-5 py-6 text-center md:py-3">
                      <div className="text-3xl font-black md:text-4xl">
                        {item.value}
                      </div>

                      <div
  className="mt-2 text-sm"
  style={{
    color: "rgba(255,255,255,0.65)",
  }}
>
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* =====================================================
        TEAM
    ====================================================== */}

        {content.team.length > 0 && (
          <section className="py-20">
            <div className="dk-container">
              <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                <div>
                  <span
                    className="text-sm font-bold"
                    style={{
                      color: "var(--dk-primary)",
                    }}
                  >
                    تیم اطلسو
                  </span>

                  <h2 className="mt-2 text-3xl font-black md:text-4xl">
                    آدم‌های پشت این فروشگاه
                  </h2>
                  <p className="max-w-md text-sm leading-8 opacity-55">
                    افرادی که هر روز تلاش می‌کنند تجربه بهتری برای مشتریان اطلسو
                    بسازند.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {content.team.map((member, index) => (
                  <div
                    key={index}
                    className="group overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
                    style={{
                      background: "var(--dk-card)",
                      borderColor: "var(--dk-border)",
                    }}
                  >
                    <div className="relative aspect-[4/4.5] overflow-hidden">
                      {member.image ? (
                        <img
                          src={member.image}
                          alt={member.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{
                            background: "color-mix(in srgb, var(--dk-primary) 5%, white)",
color: "var(--dk-primary)",
                          }}
                        >
                          <Icon icon="fa6-solid:user" width={65} />
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/50 to-transparent" />
                    </div>

                    <div className="p-5">
                      <h3 className="text-lg font-black">{member.name}</h3>

                      <p
                        className="mt-2 text-sm font-medium"
                        style={{
                          color: "var(--dk-primary)",
                        }}
                      >
                        {member.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* =====================================================
        FINAL CTA
    ====================================================== */}

        <section className="pb-20">
          <div className="dk-container">
            <div
              className="relative overflow-hidden rounded-[32px] border px-6 py-14 text-center md:px-12"
              style={{
                background: "var(--dk-card)",
                borderColor: "var(--dk-border)",
              }}
            >
              <div
                className="absolute -right-24 -top-24 h-56 w-56 rounded-full opacity-10 blur-2xl"
                style={{
                  background: "var(--dk-primary)",
                }}
              />

              <div
                className="absolute -bottom-24 -left-24 h-56 w-56 rounded-full opacity-10 blur-2xl"
                style={{
                  background: "var(--dk-primary)",
                }}
              />

              <div className="relative">
                <div
                  className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{
                    background:
                      "color-mix(in srgb, var(--dk-primary) 12%, white)",
                    color: "var(--dk-primary)",
                  }}
                >
                  <Icon icon="fa6-solid:bag-shopping" width={23} />
                </div>

                <h2 className="text-2xl font-black md:text-3xl">
                  آماده یک خرید خوب هستید؟
                </h2>

                <p className="mx-auto mt-4 max-w-xl text-sm leading-8 opacity-55">
                  محصولات ما را ببینید و تجربه متفاوتی از خرید آنلاین داشته
                  باشید.
                </p>

                <a
                  href="/products"
                  className="mt-7 inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1"
                  style={{
                    background: "var(--dk-primary)",
                  }}
                >
                  <span>شروع خرید</span>

                  <Icon icon="fa6-solid:arrow-left" width={14} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
