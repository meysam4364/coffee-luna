"use client";

import { useEffect, useState } from "react";

export default function FontLoader() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [colorsLoaded, setColorsLoaded] = useState(false);

  useEffect(() => {
    // Load fonts CSS
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    fetch(`${baseUrl}/fonts/css`)
      .then((res) => res.text())
      .then((css) => {
        const style = document.createElement("style");
        style.textContent = css;
        style.setAttribute("data-fonts", "");
        document.head.appendChild(style);
        setFontsLoaded(true);
      })
      .catch(() => {});

    // Load global colors and inject as CSS variables
    fetch(`${baseUrl}/settings/public`)
      .then((res) => res.json())
      .then((settings) => {
        if (settings?.global_colors) {
          try {
            const rawColors = settings.global_colors;

const colors =
  typeof rawColors === "string"
    ? JSON.parse(rawColors)
    : rawColors;
           const root = document.documentElement;

const primary = colors.primary || "#ef4056";
const secondary = colors.secondary || "#19bfd3";
const text = colors.text || "#3f3f3f";
const bg = colors.bg || "#f5f5f5";
const muted = colors.muted || "#81858b";

const success = colors.success || "#28C76F";
const error = colors.error || "#FF4C51";
const warning = colors.warning || "#FF9F43";

// Storefront colors
root.style.setProperty("--dk-primary", primary);
root.style.setProperty("--dk-primary-dark",
  `color-mix(in srgb, ${primary} 85%, black)`);
root.style.setProperty("--dk-secondary", secondary);

root.style.setProperty("--dk-text", text);
root.style.setProperty("--dk-text-light", muted);
root.style.setProperty("--dk-bg", bg);

root.style.setProperty("--dk-success", success);
root.style.setProperty("--dk-error", error);
root.style.setProperty("--dk-warning", warning);

// Page Builder colors
root.style.setProperty("--pb-primary", primary);
root.style.setProperty("--pb-secondary", secondary);
root.style.setProperty("--pb-text", text);
root.style.setProperty("--pb-bg", bg);
root.style.setProperty("--pb-muted", muted);

root.style.setProperty("--pb-success", success);
root.style.setProperty("--pb-error", error);
root.style.setProperty("--pb-warning", warning);
root.style.setProperty("--pb-border", "#e0e0e6");
          } catch {}
        }
        setColorsLoaded(true);
      })
      .catch(() => {});
  }, []);

  return null;
}
