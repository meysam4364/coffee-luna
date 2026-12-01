"use client";

import { useEffect, useState, useCallback } from "react";
import { Icon } from "@iconify/react";
import { mediaUrl } from "@/lib/media";
import { api } from "@/lib/api";
interface Popup {
  id: number;
  title: string;
  description: string;
  image: string;
  link: string;
  btnText: string;
  type: "CENTER" | "BOTTOM_SHEET" | "TOP_BANNER";
displayMode: "ONCE" | "EACH_VISIT" | "DAILY";
  delay: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

function shouldShow(id: number, mode: Popup["displayMode"]): boolean {
  if (typeof window === "undefined") return false;

  const key = `popup_${id}`;

  if (mode === "ONCE") {
    if (localStorage.getItem(key)) return false;
  } else if (mode === "EACH_VISIT") {
    if (sessionStorage.getItem(key)) return false;
  } else if (mode === "DAILY") {
    const stored = localStorage.getItem(key);

    if (stored === new Date().toDateString()) {
      return false;
    }
  }

  return true;
}

function markShown(id: number, mode: Popup["displayMode"]): void {
  if (typeof window === "undefined") return;

  const key = `popup_${id}`;

  if (mode === "ONCE" || mode === "DAILY") {
    localStorage.setItem(
      key,
      mode === "DAILY" ? new Date().toDateString() : "1",
    );
  } else if (mode === "EACH_VISIT") {
    sessionStorage.setItem(key, "1");
  }
}

function isInRange(startAt?: string, endAt?: string): boolean {
  const now = Date.now();
  if (startAt && new Date(startAt).getTime() > now) return false;
  if (endAt && new Date(endAt).getTime() < now) return false;
  return true;
}

export default function PopupManager() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [current, setCurrent] = useState<Popup | null>(null);
  const [visible, setVisible] = useState(false);

useEffect(() => {
  api
    .get<Popup[]>("/popups")
    .then((data) => {
      const list = Array.isArray(data) ? data : [];

      const active = list.filter(
        (p) => p.isActive && isInRange(p.startAt, p.endAt),
      );

      setPopups(active);
    })
    .catch((err) => {
      console.error("Popup Error:", err);
    });
}, []);

  const tryShowNext = useCallback(() => {
    const unseen = popups.find((p) => shouldShow(p.id, p.displayMode));
    if (unseen) {
      setCurrent(unseen);
      markShown(unseen.id, unseen.displayMode);
      setTimeout(() => setVisible(true), unseen.delay ?? 3000);
    }
  }, [popups]);

  useEffect(() => {
    if (popups.length === 0 || current) return;
    const timer = setTimeout(tryShowNext, 500);
    return () => clearTimeout(timer);
  }, [popups, current, tryShowNext]);

  const close = useCallback(() => {
    setVisible(false);
    setCurrent(null);
  }, []);

  if (!current || popups.length === 0) return null;

  const backdrop = current.type === "CENTER";

 
return (
  <>
    {/* Backdrop */}
    {backdrop && visible && (
      <div
        className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-sm transition-opacity duration-300"
        onClick={close}
      />
    )}

    {/* Popup Wrapper */}
    {visible && (
      <div
        className={`fixed z-[100] ${
          current.type === "CENTER"
            ? "inset-0 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
            : current.type === "BOTTOM_SHEET"
              ? "inset-x-0 bottom-0"
              : "inset-x-0 top-0"
        }`}
      >
        <div
          className={`relative w-full overflow-hidden bg-white shadow-2xl shadow-black/20 ${
            current.type === "CENTER"
              ? "mx-auto max-w-lg rounded-3xl animate-[popupIn_0.3s_ease-out]"
              : current.type === "BOTTOM_SHEET"
                ? "rounded-t-[28px] animate-[popupUp_0.35s_ease-out] max-h-[90dvh] overflow-y-auto"
                : "animate-[popupDown_0.35s_ease-out] max-h-[90dvh] overflow-y-auto"
          }`}
        >
          {/* Top Accent */}
          <div
            className="absolute inset-x-0 top-0 z-[2] h-1"
            style={{ background: "var(--dk-primary, #7c3aed)" }}
          />

          {/* Close Button */}
          <button
            onClick={close}
            aria-label="بستن پنجره"
            className="absolute left-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-gray-700 shadow-lg backdrop-blur-md transition-all duration-200 hover:rotate-90 hover:bg-white hover:text-red-500 active:scale-90"
          >
            <Icon icon="tabler:x" className="h-5 w-5" />
          </button>

          {/* Image */}
          {current.image && (
            <div className="relative w-full overflow-hidden bg-gray-100">
              <img
                src={mediaUrl(current.image)}
                alt={current.title || "تصویر اطلاعیه"}
                loading="lazy"
                className={`w-full object-cover ${
                  current.type === "CENTER"
                    ? "max-h-[280px] min-h-[150px]"
                    : "max-h-[240px] min-h-[120px]"
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </div>
          )}

          {/* Content */}
          <div className="p-6 sm:p-8">
            <div className="mb-5">
              <span
                className="mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold"
                style={{
                  background: "color-mix(in srgb, var(--dk-primary, #7c3aed) 10%, white)",
                  color: "var(--dk-primary, #7c3aed)",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: "var(--dk-primary, #7c3aed)" }}
                />
                اطلاعیه ویژه
              </span>

              <h3 className="text-xl font-black leading-9 text-gray-900 sm:text-2xl">
                {current.title}
              </h3>

              {current.description && (
                <p className="mt-3 whitespace-pre-line text-sm leading-8 text-gray-600 sm:text-base">
                  {current.description}
                </p>
              )}
            </div>

            {/* Action */}
            {current.link && (
              <a
                href={current.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full items-center justify-center gap-3 rounded-xl px-6 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
                style={{
                  background: "var(--dk-primary, #7c3aed)",
                }}
              >
                <span>{current.btnText || "مشاهده جزئیات"}</span>
                <Icon
                  icon="tabler:arrow-left"
                  className="h-5 w-5 transition-transform group-hover:-translate-x-1"
                />
              </a>
            )}

            {!current.link && (
              <button
                onClick={close}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-6 py-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100"
              >
                متوجه شدم
              </button>
            )}
          </div>

          {/* Bottom Sheet Handle */}
          {current.type === "BOTTOM_SHEET" && (
            <div className="pointer-events-none absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-gray-300" />
          )}
        </div>
      </div>
    )}
  </>
);

}
