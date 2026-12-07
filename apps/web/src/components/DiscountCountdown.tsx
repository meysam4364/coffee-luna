"use client";

import { useEffect, useState } from "react";

interface DiscountCountdownProps {
  endAt: string;
}

function getRemaining(endAt: string) {
  const diff = new Date(endAt).getTime() - Date.now();

  if (diff <= 0) {
    return {
      total: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);

  return {
    total: diff,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export default function DiscountCountdown({
  endAt,
}: DiscountCountdownProps) {
  const [remaining, setRemaining] = useState(() =>
    getRemaining(endAt),
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(getRemaining(endAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [endAt]);

  if (remaining.total <= 0) {
    return null;
  }

  const pad = (value: number) =>
    value.toString().padStart(2, "0");

  return (
    <div className="mt-3 rounded-xl border border-[color-mix(in_srgb,var(--dk-primary)_20%,white)] bg-[color-mix(in_srgb,var(--dk-primary)_6%,white)] px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-[var(--dk-primary)]">
          زمان باقی‌مانده تخفیف
        </span>

        <div
          dir="ltr"
          className="flex items-center gap-1 font-mono font-bold text-[var(--dk-primary)]"
        >
          {remaining.days > 0 && (
            <>
              <span>{pad(remaining.days)}</span>
              <span>:</span>
            </>
          )}

          <span>{pad(remaining.hours)}</span>
          <span>:</span>

          <span>{pad(remaining.minutes)}</span>
          <span>:</span>

          <span>{pad(remaining.seconds)}</span>
        </div>
      </div>
    </div>
  );
}