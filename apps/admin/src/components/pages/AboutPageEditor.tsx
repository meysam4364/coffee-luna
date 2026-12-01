"use client";

import { Icon } from "@iconify/react";
import { useState } from "react";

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

export interface AboutContent {
  schema_version: 1;

  hero: {
    title: string;
    description: string;
  };

  whyUs: WhyItem[];

  stats: StatItem[];

  team: TeamItem[];
}

interface Props {
  value: AboutContent;
  onChange: (value: AboutContent) => void;
}

export default function AboutPageEditor({
  value,
  onChange,
}: Props) {
const update = (
  changes: Partial<AboutContent>
) => {
  onChange({
    ...value,
    schema_version: 1,
    ...changes,
  });
};

  const updateHero = (
    field: "title" | "description",
    text: string
  ) => {
    update({
      hero: {
        ...value.hero,
        [field]: text,
      },
    });
  };

  const updateWhy = (
    index: number,
    field: keyof WhyItem,
    text: string
  ) => {
    const items = [...value.whyUs];

    items[index] = {
      ...items[index],
      [field]: text,
    };

    update({
      whyUs: items,
    });
  };

  const addWhy = () => {
    update({
      whyUs: [
        ...value.whyUs,
        {
          title: "عنوان جدید",
          description: "توضیحات کارت",
          icon: "fa6-solid:star",
        },
      ],
    });
  };

  const removeWhy = (index: number) => {
    update({
      whyUs: value.whyUs.filter(
        (_, i) => i !== index
      ),
    });
  };

  const updateStat = (
    index: number,
    field: keyof StatItem,
    text: string
  ) => {
    const items = [...value.stats];

    items[index] = {
      ...items[index],
      [field]: text,
    };

    update({
      stats: items,
    });
  };

  const addStat = () => {
    update({
      stats: [
        ...value.stats,
        {
          value: "۰+",
          label: "عنوان",
        },
      ],
    });
  };

  const removeStat = (index: number) => {
    update({
      stats: value.stats.filter(
        (_, i) => i !== index
      ),
    });
  };

  const updateTeam = (
    index: number,
    field: keyof TeamItem,
    text: string
  ) => {
    const items = [...value.team];

    items[index] = {
      ...items[index],
      [field]: text,
    };

    update({
      team: items,
    });
  };

  const addTeam = () => {
    update({
      team: [
        ...value.team,
        {
          name: "",
          role: "",
          image: "",
        },
      ],
    });
  };

  const removeTeam = (index: number) => {
    update({
      team: value.team.filter(
        (_, i) => i !== index
      ),
    });
  };

  return (
    <div className="space-y-6" dir="rtl">

      {/* HERO */}

      <section className="v-card p-5">
        <div className="mb-5 flex items-center gap-2">
          <Icon
            icon="fa6-solid:heading"
            width={20}
          />

          <h3 className="text-lg font-bold">
            بخش اصلی صفحه
          </h3>
        </div>

        <div className="grid gap-5">
          <div className="v-input">
            <label>عنوان</label>

            <input
              value={value.hero.title}
              onChange={(e) =>
                updateHero(
                  "title",
                  e.target.value
                )
              }
            />
          </div>

          <div className="v-input">
            <label>متن معرفی</label>

            <textarea
              rows={5}
              value={value.hero.description}
              onChange={(e) =>
                updateHero(
                  "description",
                  e.target.value
                )
              }
            />
          </div>
        </div>
      </section>

      {/* WHY US */}

      <section className="v-card p-5">
        <div className="mb-5 flex items-center justify-between">

          <div className="flex items-center gap-2">
            <Icon
              icon="fa6-solid:circle-check"
              width={20}
            />

            <h3 className="text-lg font-bold">
              چرا ما؟
            </h3>
          </div>

          <button
            type="button"
            className="v-btn"
            onClick={addWhy}
          >
            <Icon
              icon="fa6-solid:plus"
              width={15}
            />

            افزودن
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {value.whyUs.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border p-4"
            >
              <div className="mb-4 flex justify-between">
                <strong>
                  کارت {index + 1}
                </strong>

                <button
                  type="button"
                  className="text-red-500"
                  onClick={() =>
                    removeWhy(index)
                  }
                >
                  <Icon
                    icon="fa6-solid:trash"
                    width={16}
                  />
                </button>
              </div>

              <div className="space-y-3">

                <div className="v-input">
                  <label>آیکن</label>

                  <input
                    value={item.icon}
                    onChange={(e) =>
                      updateWhy(
                        index,
                        "icon",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="v-input">
                  <label>عنوان</label>

                  <input
                    value={item.title}
                    onChange={(e) =>
                      updateWhy(
                        index,
                        "title",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="v-input">
                  <label>توضیحات</label>

                  <textarea
                    rows={4}
                    value={item.description}
                    onChange={(e) =>
                      updateWhy(
                        index,
                        "description",
                        e.target.value
                      )
                    }
                  />
                </div>

              </div>
            </div>
          ))}
        </div>
      </section>

      {/* STATS */}

      <section className="v-card p-5">

        <div className="mb-5 flex items-center justify-between">

          <div className="flex items-center gap-2">
            <Icon
              icon="fa6-solid:chart-simple"
              width={20}
            />

            <h3 className="text-lg font-bold">
              آمار
            </h3>
          </div>

          <button
            type="button"
            className="v-btn"
            onClick={addStat}
          >
            <Icon
              icon="fa6-solid:plus"
              width={15}
            />

            افزودن
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">

          {value.stats.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border p-4"
            >

              <div className="mb-4 flex justify-between">
                <strong>
                  آمار {index + 1}
                </strong>

                <button
                  type="button"
                  className="text-red-500"
                  onClick={() =>
                    removeStat(index)
                  }
                >
                  <Icon
                    icon="fa6-solid:trash"
                    width={16}
                  />
                </button>
              </div>

              <div className="space-y-3">

                <div className="v-input">
                  <label>عدد</label>

                  <input
                    value={item.value}
                    onChange={(e) =>
                      updateStat(
                        index,
                        "value",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="v-input">
                  <label>عنوان</label>

                  <input
                    value={item.label}
                    onChange={(e) =>
                      updateStat(
                        index,
                        "label",
                        e.target.value
                      )
                    }
                  />
                </div>

              </div>
            </div>
          ))}

        </div>
      </section>

      {/* TEAM */}

      <section className="v-card p-5">

        <div className="mb-5 flex items-center justify-between">

          <div className="flex items-center gap-2">
            <Icon
              icon="fa6-solid:users"
              width={20}
            />

            <h3 className="text-lg font-bold">
              اعضای تیم
            </h3>
          </div>

          <button
            type="button"
            className="v-btn"
            onClick={addTeam}
          >
            <Icon
              icon="fa6-solid:plus"
              width={15}
            />

            افزودن عضو
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">

          {value.team.map((member, index) => (
            <div
              key={index}
              className="rounded-xl border p-4"
            >

              <div className="mb-4 flex justify-between">
                <strong>
                  عضو {index + 1}
                </strong>

                <button
                  type="button"
                  className="text-red-500"
                  onClick={() =>
                    removeTeam(index)
                  }
                >
                  <Icon
                    icon="fa6-solid:trash"
                    width={16}
                  />
                </button>
              </div>

              <div className="space-y-3">

                <div className="v-input">
                  <label>نام</label>

                  <input
                    value={member.name}
                    onChange={(e) =>
                      updateTeam(
                        index,
                        "name",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="v-input">
                  <label>سمت</label>

                  <input
                    value={member.role}
                    onChange={(e) =>
                      updateTeam(
                        index,
                        "role",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="v-input">
                  <label>آدرس تصویر</label>

                  <input
                    value={member.image}
                    onChange={(e) =>
                      updateTeam(
                        index,
                        "image",
                        e.target.value
                      )
                    }
                    placeholder="/uploads/team.jpg"
                  />
                </div>

              </div>

            </div>
          ))}

        </div>
      </section>

    </div>
  );
}