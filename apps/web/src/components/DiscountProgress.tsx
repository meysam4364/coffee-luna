"use client";

import { useEffect, useState } from "react";

interface DiscountProgressProps {
  startAt?: string | null;
  endAt?: string | null;
}

export default function DiscountProgress({
  startAt,
  endAt,
}: DiscountProgressProps) {
  const getRemaining = () => {
    const now = Date.now();

    const end = endAt ? new Date(endAt).getTime() : 0;

    const start = startAt
      ? new Date(startAt).getTime()
      : now;

    const total = Math.max(end - start, 1);
    const remaining = Math.max(end - now, 0);

    const progress = Math.min(
      100,
      Math.max(0, (remaining / total) * 100),
    );

    const totalSeconds = Math.floor(remaining / 1000);

    return {
      remaining,
      progress,
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
    };
  };

  const [time, setTime] = useState(getRemaining);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(getRemaining());
    }, 1000);

    return () => clearInterval(timer);
  }, [startAt, endAt]);

  if (!endAt || time.remaining <= 0) {
    return null;
  }

  const pad = (value: number) =>
    value.toString().padStart(2, "0");

  return (
    <div className="mt-2.5">
      {/* Progress */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-red-100">
        <div
          className="h-full rounded-full bg-red-500 transition-[width] duration-1000 ease-linear"
          style={{
            width: `${time.progress}%`,
          }}
        />
      </div>

      {/* Countdown */}
      <div
        dir="ltr"
        className="mt-1.5 flex items-center justify-center gap-1 text-[9px] font-medium text-red-500"
      >
        {time.days > 0 && (
          <>
            <span>{pad(time.days)}</span>
            <span className="text-red-300">:</span>
          </>
        )}

        <span>{pad(time.hours)}</span>
        <span className="text-red-300">:</span>

        <span>{pad(time.minutes)}</span>
        <span className="text-red-300">:</span>

        <span>{pad(time.seconds)}</span>
      </div>
    </div>
  );
}