import type { Metadata, Viewport } from "next";
import { Providers } from "@/lib/providers";
import {
  SITE_URL,
  SITE_KEYWORDS,
} from "@/lib/site-config";import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/context/ToastContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { CompareProvider } from "@/context/CompareContext";
import { WalletProvider } from "@/context/WalletContext";
import CompareBar from "@/components/CompareBar";
import MobileBottomNav from "@/components/MobileBottomNav";
import FontLoader from "@/components/FontLoader";
import "@/lib/fontawesome";
import "./globals.css";
import SupportChatWidget from "@/components/SupportChatWidget";
import StorefrontLayout from "@/components/layout/StorefrontLayout";
import { cookies } from "next/headers";

export const viewport: Viewport = {
  themeColor: "#ef4056",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};
async function getSiteSettings() {
  const apiUrl = `${
    process.env.API_INTERNAL_URL || "http://api:8000/api/v1"
  }/settings/public`;

  try {
    const res = await fetch(apiUrl, {
      cache: "no-store",
    });

    const data = await res.json();

    return {
      ...data,
      debugInfo: `API URL: ${apiUrl}
HTTP Status: ${res.status}
Maintenance: ${data.maintenanceMode}`,
    };
  } catch (error) {
    return {
      site_name: "فروشگاه من",
      site_description: "خرید آنلاین با بهترین قیمت‌ها",
      maintenanceMode: false,
      maintenanceMessage: "",
      debugInfo: `API URL: ${apiUrl}
ERROR: ${String(error)}`,
    };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();

const siteName =
  settings.shop_name ||
  settings.site_name ||
  "فروشگاه من";

const siteDescription =
  settings.shop_description ||
  settings.site_description ||
  "خرید آنلاین با بهترین قیمت‌ها و ضمانت اصالت کالا";

const faviconUrl = settings.shop_favicon
  ? settings.shop_favicon.startsWith("http")
    ? settings.shop_favicon
    : settings.shop_favicon.startsWith("/")
      ? settings.shop_favicon
      : `/${settings.shop_favicon}`
  : "/pwa-icons/icon-192.png";

  return {
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },

    description: siteDescription,

    keywords: SITE_KEYWORDS,

    manifest: "/manifest.webmanifest",

    icons: {
  icon: faviconUrl,
  apple: faviconUrl,
},

    appleWebApp: {
      capable: true,
      title: siteName,
      statusBarStyle: "default",
    },

    openGraph: {
      title: siteName,
      description: siteDescription,
      type: "website",
      locale: "fa_IR",
      siteName,
      url: SITE_URL,
    },

    alternates: {
      canonical: SITE_URL,
    },
  };
}


export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await getSiteSettings();
    let isSuperAdmin = false;

  try {
    const cookieStore = await cookies();
    const authToken = cookieStore.get("atlas_auth")?.value;

    if (authToken) {
      const apiUrl = `${
        process.env.API_INTERNAL_URL || "http://api:8000/api/v1"
      }/auth/me`;

      const authResponse = await fetch(apiUrl, {
        headers: {
          Cookie: `atlas_auth=${authToken}`,
        },
        cache: "no-store",
      });

      if (authResponse.ok) {
        const currentUser = await authResponse.json();
        isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
      }
    }
  } catch {
    isSuperAdmin = false;
  }

  const siteName = siteSettings.site_name || "فروشگاه من";

  const siteDescription =
    siteSettings.site_description ||
    "خرید آنلاین با بهترین قیمت‌ها و ضمانت اصالت کالا";

  const maintenanceMode = siteSettings.maintenanceMode === true;

  const maintenanceMessage =
    siteSettings.maintenanceMessage ||
    "فروشگاه در حال انجام به‌روزرسانی است. به‌زودی بازمی‌گردیم.";

  const jsonLdOrganization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    alternateName: siteName,
    url: SITE_URL,
    logo: `${SITE_URL}/pwa-icons/icon-512.png`,
    description: siteDescription,
    address: {
      "@type": "PostalAddress",
      addressCountry: "IR",
    },
  };

  const jsonLdWebsite = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="fa" dir="rtl">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdOrganization),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdWebsite),
          }}
        />
      </head>

      <body
        className="pb-14 md:pb-0"
        style={{
          background: "var(--dk-bg)",
          color: "var(--dk-text)",
        }}
      >
        {maintenanceMode && !isSuperAdmin ? (
          <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-slate-950 text-white">
            <div className="w-full max-w-xl text-center">
              <div className="mx-auto mb-8 flex h-28 w-28 items-center justify-center rounded-full bg-amber-400/10 text-5xl">
                🛠️
              </div>

              <p className="mb-4 text-sm font-medium tracking-widest text-amber-400">
                MAINTENANCE MODE
              </p>

              <h1 className="mb-6 text-2xl font-extrabold leading-relaxed sm:text-4xl">
                سایت در حال به‌روزرسانی می‌باشد
              </h1>

              <p className="mx-auto max-w-md text-base leading-9 text-slate-300">
                {maintenanceMessage}
              </p>

              <div className="mx-auto mt-9 h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-amber-400" />
              </div>

              <p className="mt-8 text-sm text-slate-500">
                از شکیبایی شما سپاسگزاریم ❤️
              </p>
            </div>
          </main>
        ) : (
          <Providers>
            <CartProvider>
              <WalletProvider>
                <WishlistProvider>
                  <CompareProvider>
                    <ToastProvider>
                      <FontLoader />

                      <StorefrontLayout>
                        {children}
                      </StorefrontLayout>

                      <MobileBottomNav />
                      <CompareBar />
                      <SupportChatWidget />
                    </ToastProvider>
                  </CompareProvider>
                </WishlistProvider>
              </WalletProvider>
            </CartProvider>
          </Providers>
        )}
      </body>
    </html>
  );
}
