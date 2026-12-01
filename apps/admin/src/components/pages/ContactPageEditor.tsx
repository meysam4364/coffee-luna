"use client";

import { Icon } from "@iconify/react";

export interface ContactContent {
  schema_version: 1;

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
}
interface Props {
  value: ContactContent;
  onChange: (value: ContactContent) => void;
}

export default function ContactPageEditor({
  value,
  onChange,
}: Props) {
const update = (
  changes: Partial<ContactContent>
) => {
  onChange({
    ...value,
    schema_version: 1,
    ...changes,
  });
};

  const updateArray = (
    key:
      | "phones"
      | "emails"
      | "workingHours",
    index: number,
    text: string
  ) => {
    const items = [...value[key]];

    items[index] = text;

    update({
      [key]: items,
    } as Partial<ContactContent>);
  };

  const addArrayItem = (
    key:
      | "phones"
      | "emails"
      | "workingHours"
  ) => {
    update({
      [key]: [
        ...value[key],
        "",
      ],
    } as Partial<ContactContent>);
  };

  const removeArrayItem = (
    key:
      | "phones"
      | "emails"
      | "workingHours",
    index: number
  ) => {
    update({
      [key]: value[key].filter(
        (_, i) => i !== index
      ),
    } as Partial<ContactContent>);
  };

  return (
  <div
    className="space-y-6"
    dir="rtl"
  >
    {/* HEADER */}
    <div
      className="relative overflow-hidden rounded-3xl border p-6"
      style={{
        background:
          "linear-gradient(135deg, var(--v-card), color-mix(in srgb, var(--v-primary) 6%, var(--v-card)))",
        borderColor: "var(--v-border)",
      }}
    >
      <div
        className="absolute -left-16 -top-16 h-40 w-40 rounded-full opacity-10 blur-3xl"
        style={{
          background: "var(--v-primary)",
        }}
      />

      <div className="relative flex items-center gap-4">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
          style={{
            background:
              "color-mix(in srgb, var(--v-primary) 12%, transparent)",
            color: "var(--v-primary)",
          }}
        >
          <Icon
            icon="fa6-solid:address-book"
            width={24}
          />
        </div>

        <div>
          <h2 className="text-xl font-black">
            اطلاعات تماس
          </h2>

          <p className="mt-1 text-sm opacity-60">
            اطلاعاتی که در صفحه تماس با ما به کاربران نمایش داده می‌شود.
          </p>
        </div>
      </div>
    </div>

    {/* HERO */}
    <section className="v-card overflow-hidden">
      <div
        className="border-b p-5"
        style={{
          borderColor: "var(--v-border)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 10%, transparent)",
              color: "var(--v-primary)",
            }}
          >
            <Icon
              icon="fa6-solid:heading"
              width={18}
            />
          </div>

          <div>
            <h3 className="font-bold">
              معرفی صفحه
            </h3>

            <p className="mt-1 text-xs opacity-50">
              عنوان و توضیحی که در ابتدای صفحه تماس نمایش داده می‌شود.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="v-input">
          <label>
            عنوان صفحه
          </label>

          <input
            value={value.hero.title}
            placeholder="تماس با ما"
            onChange={(e) =>
              update({
                hero: {
                  ...value.hero,
                  title: e.target.value,
                },
              })
            }
          />
        </div>

        <div className="v-input">
          <label>
            توضیحات
          </label>

          <textarea
            rows={5}
            value={value.hero.description}
            placeholder="چطور می‌توانیم به شما کمک کنیم؟"
            onChange={(e) =>
              update({
                hero: {
                  ...value.hero,
                  description: e.target.value,
                },
              })
            }
          />

          <div className="mt-2 text-xs opacity-45">
            بهتر است این متن کوتاه و دوستانه باشد.
          </div>
        </div>
      </div>
    </section>

    {/* ADDRESS */}
    <section className="v-card overflow-hidden">
      <div
        className="border-b p-5"
        style={{
          borderColor: "var(--v-border)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 10%, transparent)",
              color: "var(--v-primary)",
            }}
          >
            <Icon
              icon="fa6-solid:location-dot"
              width={18}
            />
          </div>

          <div>
            <h3 className="font-bold">
              آدرس فروشگاه
            </h3>

            <p className="mt-1 text-xs opacity-50">
              آدرس کامل محل فروشگاه یا دفتر
            </p>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="v-input">
          <label>
            آدرس
          </label>

          <textarea
            rows={4}
            value={value.address}
            placeholder="تهران، خیابان ...، پلاک ..."
            onChange={(e) =>
              update({
                address: e.target.value,
              })
            }
          />
        </div>

        {value.address && (
          <div
            className="mt-4 flex items-start gap-3 rounded-2xl p-4 text-sm"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 5%, transparent)",
            }}
          >
            <Icon
              icon="fa6-solid:circle-info"
              width={16}
              className="mt-0.5 shrink-0"
              style={{
                color: "var(--v-primary)",
              }}
            />

            <span className="leading-7 opacity-70">
              این آدرس در بخش اطلاعات تماس فروشگاه نمایش داده خواهد شد.
            </span>
          </div>
        )}
      </div>
    </section>

    {/* PHONES */}
    <section className="v-card overflow-hidden">
      <div
        className="border-b p-5"
        style={{
          borderColor: "var(--v-border)",
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background:
                  "color-mix(in srgb, var(--v-primary) 10%, transparent)",
                color: "var(--v-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:phone"
                width={18}
              />
            </div>

            <div>
              <h3 className="font-bold">
                شماره‌های تماس
              </h3>

              <p className="mt-1 text-xs opacity-50">
                شماره‌هایی که مشتریان می‌توانند با شما تماس بگیرند.
              </p>
            </div>
          </div>

          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 9%, transparent)",
              color: "var(--v-primary)",
            }}
          >
            {value.phones.length} شماره
          </span>
        </div>
      </div>

      <div className="p-5">
        <ArrayEditor
          title=""
          icon="fa6-solid:phone"
          items={value.phones}
          placeholder="۰۲۱-..."
          onAdd={() =>
            addArrayItem("phones")
          }
          onChange={(index, value) =>
            updateArray(
              "phones",
              index,
              value
            )
          }
          onRemove={(index) =>
            removeArrayItem(
              "phones",
              index
            )
          }
        />
      </div>
    </section>

    {/* EMAILS */}
    <section className="v-card overflow-hidden">
      <div
        className="border-b p-5"
        style={{
          borderColor: "var(--v-border)",
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background:
                  "color-mix(in srgb, var(--v-primary) 10%, transparent)",
                color: "var(--v-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:envelope"
                width={18}
              />
            </div>

            <div>
              <h3 className="font-bold">
                ایمیل‌ها
              </h3>

              <p className="mt-1 text-xs opacity-50">
                ایمیل پشتیبانی، فروش یا ارتباط با مشتریان.
              </p>
            </div>
          </div>

          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 9%, transparent)",
              color: "var(--v-primary)",
            }}
          >
            {value.emails.length} ایمیل
          </span>
        </div>
      </div>

      <div className="p-5">
        <ArrayEditor
          title=""
          icon="fa6-solid:envelope"
          items={value.emails}
          placeholder="info@example.com"
          onAdd={() =>
            addArrayItem("emails")
          }
          onChange={(index, value) =>
            updateArray(
              "emails",
              index,
              value
            )
          }
          onRemove={(index) =>
            removeArrayItem(
              "emails",
              index
            )
          }
        />
      </div>
    </section>

    {/* WORKING HOURS */}
    <section className="v-card overflow-hidden">
      <div
        className="border-b p-5"
        style={{
          borderColor: "var(--v-border)",
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background:
                  "color-mix(in srgb, var(--v-primary) 10%, transparent)",
                color: "var(--v-primary)",
              }}
            >
              <Icon
                icon="fa6-solid:clock"
                width={18}
              />
            </div>

            <div>
              <h3 className="font-bold">
                ساعات کاری
              </h3>

              <p className="mt-1 text-xs opacity-50">
                زمان فعالیت فروشگاه یا پاسخگویی پشتیبانی.
              </p>
            </div>
          </div>

          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{
              background:
                "color-mix(in srgb, var(--v-primary) 9%, transparent)",
              color: "var(--v-primary)",
            }}
          >
            {value.workingHours.length} مورد
          </span>
        </div>
      </div>

      <div className="p-5">
        <ArrayEditor
          title=""
          icon="fa6-solid:clock"
          items={value.workingHours}
          placeholder="شنبه تا چهارشنبه: ۹ تا ۱۸"
          onAdd={() =>
            addArrayItem("workingHours")
          }
          onChange={(index, value) =>
            updateArray(
              "workingHours",
              index,
              value
            )
          }
          onRemove={(index) =>
            removeArrayItem(
              "workingHours",
              index
            )
          }
        />
      </div>
    </section>

    {/* PREVIEW INFO */}
    <div
      className="flex items-start gap-3 rounded-2xl border p-4"
      style={{
        borderColor:
          "color-mix(in srgb, var(--v-primary) 15%, var(--v-border))",
        background:
          "color-mix(in srgb, var(--v-primary) 4%, transparent)",
      }}
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        style={{
          background:
            "color-mix(in srgb, var(--v-primary) 10%, transparent)",
          color: "var(--v-primary)",
        }}
      >
        <Icon
          icon="fa6-solid:lightbulb"
          width={16}
        />
      </div>

      <div>
        <div className="text-sm font-bold">
          نکته
        </div>

        <p className="mt-1 text-xs leading-6 opacity-60">
          برای ظاهر حرفه‌ای‌تر، اطلاعات تماس را کوتاه و دقیق وارد کنید.
          شماره‌های تماس، ایمیل‌ها و ساعات کاری به صورت جداگانه در صفحه
          تماس با ما نمایش داده می‌شوند.
        </p>
      </div>
    </div>
  </div>
);
}

function ArrayEditor({
  title,
  icon,
  items,
  placeholder,
  onAdd,
  onChange,
  onRemove,
}: {
  title: string;
  icon: string;
  items: string[];
  placeholder: string;
  onAdd: () => void;
  onChange: (
    index: number,
    value: string
  ) => void;
  onRemove: (
    index: number
  ) => void;
}) {
 return (
  <div dir="rtl">
    {/* HEADER */}
    <div className="mb-4 flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background:
              "color-mix(in srgb, var(--v-primary) 10%, transparent)",
            color: "var(--v-primary)",
          }}
        >
          <Icon
            icon={icon}
            width={18}
          />
        </div>

        <div className="min-w-0">
          {title && (
            <h3 className="truncate text-base font-bold">
              {title}
            </h3>
          )}

          {items.length > 0 && (
            <p className="mt-1 text-xs opacity-45">
              {items.length} مورد ثبت شده
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        className="v-btn shrink-0"
        onClick={onAdd}
      >
        <Icon
          icon="fa6-solid:plus"
          width={14}
        />

        <span>
          افزودن
        </span>
      </button>
    </div>

    {/* EMPTY STATE */}
    {items.length === 0 ? (
      <div
        className="rounded-2xl border border-dashed p-7 text-center"
        style={{
          borderColor: "var(--v-border)",
          background:
            "color-mix(in srgb, var(--v-primary) 3%, transparent)",
        }}
      >
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            background:
              "color-mix(in srgb, var(--v-primary) 9%, transparent)",
            color: "var(--v-primary)",
          }}
        >
          <Icon
            icon={icon}
            width={20}
          />
        </div>

        <div className="text-sm font-bold">
          هنوز موردی اضافه نشده
        </div>

        <p className="mt-1 text-xs opacity-50">
          برای شروع، روی دکمه «افزودن» کلیک کنید.
        </p>
      </div>
    ) : (
      /* ITEMS */
      <div className="space-y-3">
        {items.map((item, index) => (
          <div
            key={index}
            className="group flex items-center gap-3 rounded-2xl border p-3 transition-all"
            style={{
              borderColor: "var(--v-border)",
              background: "var(--v-card)",
            }}
          >
            {/* NUMBER */}
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black"
              style={{
                background:
                  "color-mix(in srgb, var(--v-primary) 8%, transparent)",
                color: "var(--v-primary)",
              }}
            >
              {index + 1}
            </div>

            {/* INPUT */}
            <div className="v-input min-w-0 flex-1">
              <input
                value={item}
                placeholder={placeholder}
                onChange={(e) =>
                  onChange(
                    index,
                    e.target.value
                  )
                }
              />
            </div>

            {/* DELETE */}
            <button
              type="button"
              title="حذف"
              aria-label="حذف"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-red-500 transition-all hover:bg-red-500/10"
              style={{
                borderColor: "var(--v-border)",
              }}
              onClick={() =>
                onRemove(index)
              }
            >
              <Icon
                icon="fa6-solid:trash"
                width={15}
              />
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);
}