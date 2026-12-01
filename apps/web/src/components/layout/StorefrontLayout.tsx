"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isPanelPage =
    pathname === "/panel" || pathname.startsWith("/panel/");

  return (
    <div
      dir="rtl"
      className="min-h-screen flex flex-col"
      style={{
        background: "var(--dk-bg)",
        color: "var(--dk-text)",
      }}
    >
      <ScrollToTop />
      {!isPanelPage && <Header />}

      <main className="flex-1 min-w-0">
        {children}
      </main>

      {!isPanelPage && <Footer />}
    </div>
  );
}