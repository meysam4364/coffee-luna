"use client";

import { useEffect, useState  , useRef} from "react";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import dynamic from "next/dynamic";
import DiscountProgress from "@/components/DiscountProgress";
import { Icon } from "@iconify/react";
const PageSectionRenderer = dynamic(
  () => import("@/components/page-sections/PageSectionRenderer"),
  { ssr: false },
);
const StoriesBar = dynamic(() => import("@/components/stories/StoriesBar"), {
  ssr: false,
});
const PopupManager = dynamic(() => import("@/components/popups/PopupManager"), {
  ssr: false,
});
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMobile,
  faShirt,
  faLaptop,
  faHome,
  faBook,
  faGamepad,
  faFutbol,
  faStethoscope,
  faBolt,
  faComment,
  faTv,
  faX,
} from "@fortawesome/free-solid-svg-icons";

interface Product {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  discountStartAt: string | null;
discountEndAt: string | null;
  images: string[];
  category?: { id: number; name: string };
}
interface Category {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
}
interface Slide {
  id: number;

  title: string;
  description: string | null;

  bgColor: string;
  image: string | null;

  showTitle: boolean;
  showDescription: boolean;
  showButton: boolean;

  buttonText: string | null;
  link: string | null;

  contentPosition: "LEFT" | "CENTER" | "RIGHT";

  sortOrder: number;
  isActive: boolean;
}
interface Section {
  type: string;
  title: string;
  sort: string;
  count: number;
  categoryId?: number;
}
interface PromoBanner {
  id: number;
  badge: string | null;
  title: string;
  description: string | null;
  image: string | null;
  buttonText: string | null;
  link: string | null;
  sortOrder: number;
  isActive: boolean;
}

function ProductSlider({
  products,
  isWishlisted,
  toggle,
}: {
  products: Product[];
  isWishlisted: (id: number) => boolean;
  toggle: (id: number) => void;
}) {
  const sliderRef = useRef<HTMLDivElement>(null);

  const scrollPositionRef = useRef(0);


  const dragRef = useRef({
    startX: 0,
    startScrollLeft: 0,
    isDown: false,
    isDragging: false,
    pointerId: -1,
  });

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    // فقط کلیک چپ موس
    if (e.pointerType === "mouse" && e.button !== 0) {
      return;
    }

    const slider = sliderRef.current;

    if (!slider) return;

    dragRef.current = {
      startX: e.clientX,
      startScrollLeft: slider.scrollLeft,
      isDown: true,
      isDragging: false,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const slider = sliderRef.current;
    const drag = dragRef.current;

    if (!slider || !drag.isDown) {
      return;
    }

    if (drag.pointerId !== e.pointerId) {
      return;
    }

    const distance = e.clientX - drag.startX;

    // هنوز Drag شروع نشده
    if (!drag.isDragging) {
      if (Math.abs(distance) < 8) {
        return;
      }

      drag.isDragging = true;

      e.preventDefault();

      slider.setPointerCapture(e.pointerId);
    }

    e.preventDefault();

    const newScrollLeft =
      drag.startScrollLeft - distance;

    slider.scrollLeft = newScrollLeft;

    // خیلی مهم:
    // موقعیت فعلی را ذخیره می‌کنیم
    scrollPositionRef.current = newScrollLeft;
  };

  const handleScroll = () => {
    const slider = sliderRef.current;

    if (!slider) return;

    // موقعیت واقعی فعلی را ذخیره کن
    scrollPositionRef.current = slider.scrollLeft;
  };

  const finishDrag = (
    e?: React.PointerEvent<HTMLDivElement>
  ) => {
    const slider = sliderRef.current;
    const drag = dragRef.current;

    if (
      e &&
      drag.pointerId !== -1 &&
      e.pointerId !== drag.pointerId
    ) {
      return;
    }

    // آخرین موقعیت را قبل از پایان Drag ذخیره کن
    if (slider) {
      scrollPositionRef.current = slider.scrollLeft;
    }

    if (
      slider &&
      e &&
      slider.hasPointerCapture(e.pointerId)
    ) {
      slider.releasePointerCapture(e.pointerId);
    }

    drag.isDown = false;
    drag.pointerId = -1;
  };

  const handlePointerUp = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    finishDrag(e);

    // اجازه بده click بعد از pointerup تشخیص داده شود
    requestAnimationFrame(() => {
      dragRef.current.isDragging = false;
    });
  };

  const handlePointerCancel = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    finishDrag(e);

    dragRef.current.isDragging = false;
  };

  const handleClickCapture = (
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    if (dragRef.current.isDragging) {
      e.preventDefault();
      e.stopPropagation();
    }
  };


  return (
    <div
      ref={sliderRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClickCapture={handleClickCapture}
      onScroll={handleScroll}
      className="
  flex
  gap-3
  overflow-x-auto
  overflow-y-hidden
  overscroll-x-contain
  scrollbar-hide
  pb-2
  cursor-grab
  select-none
  touch-pan-y
"
     style={{
  userSelect: "none",
  WebkitUserSelect: "none",
  touchAction: "pan-y",
}}
    >
      {products.map((product) => (
        <div
          key={product.id}
          className="w-44 shrink-0 md:w-48"
          draggable={false}
          onDragStart={(e) => {
            e.preventDefault();
          }}
        >
          <ProductCard
            product={product}
            wishlisted={isWishlisted(product.id)}
            onToggleWishlist={() =>
              toggle(product.id)
            }
          />
        </div>
      ))}
    </div>
  );
}
export default function HomePage() {
  const { isWishlisted, toggle } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [amazing, setAmazing] = useState<Product[]>([]);
  const [amazingDesign, setAmazingDesign] = useState({
  amazing_bg_type: "gradient",
  amazing_bg_color1: "#9f1830",
  amazing_bg_color2: "#d72843",
  amazing_bg_image: "",
  amazing_bg_overlay: "25",
  amazing_text_color: "#ffffff",
});
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [promoBanners, setPromoBanners] = useState<PromoBanner[]>([]);
  const [bestSelling, setBestSelling] = useState<Product[]>([]);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [siteSettings, setSiteSettings] = useState<any>(null);

  const formatPrice = (price: number | string | null | undefined) => {
  if (price == null || price === "") return "۰";

  const number = Number(price);

  if (Number.isNaN(number)) return "۰";

  const formatted = Math.round(number).toLocaleString("en-US");

  return formatted.replace(
    /\d/g,
    (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]
  );
};

  const [siteImages, setSiteImages] = useState<
  {
    id: number;
    image: string;
    link: string | null;
    sortOrder: number;
    isActive: boolean;
  }[]
>([]);
  const [sectionProducts, setSectionProducts] = useState<
    Record<number, Product[]>
  >({});
  const [pageSections, setPageSections] = useState<any[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIdx((prev) => {
        if (slides.length === 0) return 0;
        return (prev + 1) % slides.length;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [slides.length]);

useEffect(() => {
  Promise.all([
    api.get<{ data: Product[] }>("/products?sort=newest&take=12"),

    api.get<{ data: Product[] }>("/products?hasDiscount=true&take=8"),

    api.get<{ id: number; name: string; slug: string }[]>("/categories"),

    api.get<Slide[]>("/slides/active"),

    api.get<{ sections: Section[]; [key: string]: any }>(
      "/settings/public",
    ),

    api.get<any[]>("/page-sections").catch(() => []),

    api.get<PromoBanner[]>("/promo-banners/active"),

    api.get<any[]>("/site-images/active"),

    api.get<{ data: Product[] }>("/products?sort=top_rated&take=15"),

    api.get<{ data: Product[] }>("/products?sort=best_selling&take=9"),
  ])
    .then(
      ([
        prodRes,
        amaRes,
        cats,
        slidesData,
        settings,
        pSections,
        promoData,
        siteImagesData,
        bestSellingRes,
        recommendedRes,
      ]) => {
        setProducts(prodRes.data || []);
        setAmazing(amaRes.data || []);
        setCategories(cats || []);
        setSlides(slidesData || []);
        setBestSelling(bestSellingRes.data || []);
        setSiteSettings(settings);
        setSections(settings.sections || []);

        setAmazingDesign({
          amazing_bg_type: settings.amazing_bg_type || "gradient",
          amazing_bg_color1: settings.amazing_bg_color1 || "#9f1830",
          amazing_bg_color2: settings.amazing_bg_color2 || "#d72843",
          amazing_bg_image: settings.amazing_bg_image || "",
          amazing_bg_overlay: settings.amazing_bg_overlay || "25",
          amazing_text_color: settings.amazing_text_color || "#ffffff",
        });

        setPageSections(
          Array.isArray(pSections) ? pSections : [],
        );

        setPromoBanners(
          Array.isArray(promoData) ? promoData : [],
        );

        setRecommended(recommendedRes.data || []);

        setSiteImages(
          Array.isArray(siteImagesData) ? siteImagesData : [],
        );
      },
    )
    .catch((error) => {
      console.error("خطا در دریافت اطلاعات صفحه اصلی:", error);
    })
    .finally(() => setLoading(false));
}, []);


useEffect(() => {
  console.log("SECTIONS EFFECT:", sections);

  if (sections.length === 0) return;
    Promise.all(
      sections.map((sec, i) => {
        let url = `/products?sort=${sec.sort}&take=${sec.count}`;
        if (sec.type === "category" && sec.categoryId)
          url += `&categoryId=${sec.categoryId}`;
        return api
  .get<{ data: Product[] }>(url)
  .then((res) => {
    console.log("SECTION PRODUCTS:", i, url, res);
    return { i, products: res.data };
  })
  .catch((err) => {
    console.error("SECTION PRODUCTS ERROR:", i, url, err);
    return { i, products: [] };
  });
      }),
    ).then((results) => {
  setSectionProducts((prev) => {
    const next = { ...prev };

    results.forEach((r) => {
      next[r.i] = r.products;
    });

    return next;
  });
  });
  }, [sections]);

  const catIcons = [
    faMobile,
    faShirt,
    faLaptop,
    faHome,
    faBook,
    faGamepad,
    faFutbol,
    faStethoscope,
  ];




  return (
    <>


      {/* Hero Banner */}
{slides.length > 0 && (
  <section className="w-full px-5 !mt-5 md:!mt-4 pb-2 md:pb-5 md:dk-container">
    <div className="relative w-full overflow-hidden rounded-2xl aspect-[16/6] md:aspect-[16/5]">
      {slides.map((slide, i) => {
        const position =
          slide.contentPosition === "LEFT"
            ? "items-start text-left"
            : slide.contentPosition === "CENTER"
              ? "items-center text-center"
              : "items-end text-right";

        return (
          <div
            key={slide.id ?? i}
            className={`absolute inset-0 transition-opacity duration-500 ${
              i === slideIdx
                ? "opacity-100 z-10"
                : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            {/* Background */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${slide.bgColor}`}
            />

            {/* Banner Image */}
{slide.image && (
  <img
    src={mediaUrl(slide.image)}
    alt={slide.title || "بنر"}
    className="absolute inset-0 h-full w-full object-cover object-center"
  />
)}

            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-black/10" />

            {/* Content */}
            <div
              className={`relative z-10 h-full flex flex-col justify-center px-6 md:px-12 ${position}`}
            >
              <div className="max-w-xl">
                {/* Title */}
                {slide.showTitle && slide.title && (
                  <h2 className="text-lg md:text-3xl font-bold mb-1 md:mb-3 text-white">
                    {slide.title}
                  </h2>
                )}

                {/* Description */}
                {slide.showDescription && slide.description && (
                  <p className="text-xs md:text-base text-white/80 mb-3 md:mb-6">
                    {slide.description}
                  </p>
                )}

                {/* Button */}
                {slide.showButton && (
                  <Link
                    href={slide.link || "/products"}
                    className="inline-block bg-white/20 backdrop-blur-sm rounded-lg px-4 md:px-6 py-1.5 md:py-2.5 text-xs md:text-sm font-medium text-white hover:bg-white/30 transition"
                  >
                    {slide.buttonText || "مشاهده محصولات"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Dots */}
      <div className="absolute bottom-3 md:bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
        {slides.map((_: any, i: number) => (
          <button
            key={i}
            type="button"
            onClick={() => setSlideIdx(i)}
            className={`w-2 md:w-2.5 h-2 md:h-2.5 rounded-full transition-all ${
              i === slideIdx
                ? "bg-white w-6 md:w-8"
                : "bg-white/50"
            }`}
          />
        ))}
      </div>
    </div>
  </section>
)}




      {/* Stories */}
      <StoriesBar />



{/* Amazing Offers */}
{amazing.length > 0 && (
  <section className="dk-container pb-5 md:pb-8">
    <div
      className="relative overflow-hidden rounded-2xl md:rounded-3xl"
      style={{
        background:
          amazingDesign.amazing_bg_type === "solid"
            ? amazingDesign.amazing_bg_color1
            : amazingDesign.amazing_bg_type === "image" &&
                amazingDesign.amazing_bg_image
              ? `linear-gradient(rgba(0,0,0,${Math.min(
                  90,
                  Math.max(
                    0,
                    Number(amazingDesign.amazing_bg_overlay) || 0,
                  ),
                ) / 100}), rgba(0,0,0,${Math.min(
                  90,
                  Math.max(
                    0,
                    Number(amazingDesign.amazing_bg_overlay) || 0,
                  ),
                ) / 100})), url("${mediaUrl(
                  amazingDesign.amazing_bg_image,
                )}")`
              : `linear-gradient(135deg, ${amazingDesign.amazing_bg_color1} 0%, ${amazingDesign.amazing_bg_color2} 100%)`,

        backgroundSize: "cover",
        backgroundPosition: "center",

        boxShadow: "0 12px 40px rgba(190, 30, 55, 0.18)",
      }}
    >
      {/* Decorative Background */}
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-10 h-72 w-72 rounded-full bg-black/10 blur-3xl" />

      <div className="relative p-3 sm:p-5 lg:p-6">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2 md:mb-5 md:gap-3">
          <div className="flex min-w-0 items-center gap-2 md:gap-3">
            {/* Icon */}
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm md:h-11 md:w-11 md:rounded-2xl"
              style={{
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)",
              }}
            >
              <FontAwesomeIcon
                icon={faBolt}
                className="text-base md:text-xl"
                style={{
                  color: amazingDesign.amazing_text_color,
                }}
              />
            </div>

            {/* Title */}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className="truncate text-sm font-extrabold md:text-lg"
                  style={{
                    color: amazingDesign.amazing_text_color,
                  }}
                >
                  پیشنهاد شگفت‌انگیز
                </h3>

                <span
                  className="hidden rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-medium backdrop-blur-sm sm:inline-flex"
                  style={{
                    color: amazingDesign.amazing_text_color,
                  }}
                >
                  فرصت محدود
                </span>
              </div>

              <p
                className="mt-0.5 text-[9px] opacity-65 md:text-[11px]"
                style={{
                  color: amazingDesign.amazing_text_color,
                }}
              >
                تخفیف‌های ویژه با زمان محدود
              </p>
            </div>
          </div>

          {/* All Products */}
          <Link
            href="/products"
            className="group flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-1.5 text-[9px] font-medium backdrop-blur-sm transition-all duration-200 hover:border-white hover:bg-white hover:text-[var(--dk-primary)] md:gap-1.5 md:px-4 md:py-2 md:text-[11px]"
            style={{
              color: amazingDesign.amazing_text_color,
            }}
          >
            مشاهده همه

            <Icon
              icon="tabler:arrow-left"
              className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5 md:h-3.5 md:w-3.5"
            />
          </Link>
        </div>

        {/* Products */}
        <div
          className="scrollbar-hide flex gap-2 overflow-x-auto pb-1 md:gap-3"
          dir="rtl"
        >
          {amazing.map((p) => {
            const hasDiscount =
              !!p.salePrice && p.salePrice < p.price;

            const discountPercent = hasDiscount
              ? Math.round(
                  ((p.price - p.salePrice!) / p.price) * 100,
                )
              : 0;

            const currentPrice = p.salePrice || p.price;

            return (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                className="group relative w-[148px] shrink-0 overflow-hidden rounded-xl bg-white p-2 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:w-[175px] sm:p-2.5 md:w-[195px] md:rounded-2xl"
              >
                {/* Image */}
                <div className="relative mb-2 aspect-square overflow-hidden rounded-lg bg-gray-50 md:mb-2.5 md:rounded-xl">
                  {p.images?.[0] ? (
                    <img
                      src={mediaUrl(p.images[0])}
                      alt={p.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-300">
                      <Icon
                        icon="tabler:photo-off"
                        className="h-8 w-8 md:h-10 md:w-10"
                      />
                    </div>
                  )}

                  {/* Image Overlay */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  {/* Discount Badge */}
                  {hasDiscount && (
                    <span className="absolute right-1.5 top-1.5 flex items-center rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md md:right-2 md:top-2 md:px-2 md:py-1 md:text-[10px]">
                      {discountPercent}٪
                    </span>
                  )}

                  {/* Limited Offer Badge */}
                  {hasDiscount && (
                    <span className="absolute right-1.5 top-8 flex items-center gap-1 rounded-full bg-white/90 px-1.5 py-1 text-[7px] font-medium text-[var(--dk-primary)] shadow-sm backdrop-blur-sm md:right-2 md:top-10 md:px-2 md:text-[8px]">
                      <FontAwesomeIcon
                        icon={faBolt}
                        className="text-[7px] md:text-[8px]"
                      />
                      پیشنهاد ویژه
                    </span>
                  )}
                </div>

                {/* Title */}
                <h4 className="min-h-[36px] line-clamp-2 text-[11px] font-semibold leading-[18px] text-gray-800 transition-colors group-hover:text-[var(--dk-primary)] md:min-h-[42px] md:text-[12px] md:leading-5">
                  {p.title}
                </h4>

                {/* Price */}
                <div className="mt-2 md:mt-2.5">
                  <div className="flex items-end justify-between gap-1">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1">
                        <span className="truncate text-[13px] font-extrabold tracking-tight text-gray-900 md:text-[16px]">
                          {formatPrice(currentPrice)}
                        </span>

                        <span className="shrink-0 text-[8px] font-medium text-gray-400 md:text-[9px]">
                          ریال
                        </span>
                      </div>

                      {hasDiscount && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-[9px] text-gray-400 line-through md:text-[10px]">
                            {formatPrice(p.price)}
                          </span>

                          <span className="text-[8px] font-bold text-green-600 md:text-[9px]">
                            صرفه‌جویی {formatPrice(p.price - p.salePrice!)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Discount Progress */}
                {hasDiscount && p.discountEndAt && (
                  <div className="mt-2 border-t border-gray-100 pt-2 md:mt-3 md:pt-2.5">
                    <DiscountProgress
                      startAt={p.discountStartAt}
                      endAt={p.discountEndAt}
                    />
                  </div>
                )}

                {/* Hover Arrow */}
                <div className="absolute bottom-3 left-3 flex h-6 w-6 translate-x-1 items-center justify-center rounded-full bg-red-50 text-[var(--dk-primary)] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                  <Icon
                    icon="tabler:arrow-left"
                    className="h-3.5 w-3.5"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  </section>
)}


{promoBanners.length > 0 && (
  <section className="dk-container !mt-6 md:!mt-8 pb-6 md:pb-8">
    <div className="grid grid-cols-2 gap-3">
      {promoBanners.map((banner) => (
        <Link
          key={banner.id}
          href={banner.link || "/products"}
className="relative h-30 sm:h-36 md:h-60 rounded-xl md:rounded-3xl overflow-hidden group bg-gray-900"        >
          {banner.image && (
            <img
              src={mediaUrl(banner.image)}
              alt={banner.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-900 group-hover:scale-105"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/10 to-transparent" />

          <div className="relative z-10 h-full flex items-center p-6 md:p-8 text-white">
            <div className="max-w-[230px]">
              {banner.badge && (
                <span className="text-[10px] bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full">
                  {banner.badge}
                </span>
              )}

              <h3 className="text-xl md:text-2xl font-bold mt-4">
                {banner.title}
              </h3>

              {banner.description && (
                <p className="text-xs text-white/70 mt-2">
                  {banner.description}
                </p>
              )}

              {banner.buttonText && (
                <div className="flex items-center gap-2 mt-4 text-xs font-medium">
                  {banner.buttonText}

                  <span className="transition-transform group-hover:-translate-x-1">
                    ←
                  </span>
                </div>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  </section>
)}




{/* Category Icons */}
{categories.length > 0 && (
  <section className="dk-container !mt-5 md:!mt-4 pb-4 md:pb-8">
    <div className="dk-card overflow-hidden p-3 sm:p-5">
      <div className="scrollbar-hide flex items-start gap-4 overflow-x-auto overscroll-x-contain sm:gap-6 md:justify-between">
        {categories.map((cat, i) => (
          <Link
            key={cat.id}
            href={`/category/${cat.id}`}
            className="group flex w-[68px] shrink-0 flex-col items-center gap-2 sm:w-[84px]"
          >
            {/* Category Icon */}
            <div className="flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full bg-[var(--dk-bg)] ring-1 ring-[var(--dk-border)] transition-all duration-200 group-hover:scale-105 group-hover:ring-[var(--dk-primary)] sm:h-20 sm:w-20">
              {cat.image ? (
                <img
                  src={mediaUrl(cat.image)}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <FontAwesomeIcon
                  icon={catIcons[i % catIcons.length]}
                  className="h-5 w-5 text-[var(--dk-primary)] sm:h-6 sm:w-6"
                />
              )}
            </div>

            {/* Category Name */}
            <span className="line-clamp-2 w-full text-center text-[11px] font-medium leading-5 text-[var(--dk-text-light)] transition-colors group-hover:text-[var(--dk-primary)] sm:text-sm">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  </section>
)}







{/* Best Selling Products */}
{bestSelling.length > 0 && (
  <section className="dk-container !mt-5 pb-4 md:!mt-8">
    <div className="overflow-hidden rounded-2xl border border-[var(--dk-border)] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">

      {/* Section Header */}
      <div className="flex items-center justify-between border-b border-[var(--dk-border)] px-3 py-3 md:px-5 md:py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base md:text-xl">🔥</span>
            <h3 className="text-sm font-extrabold text-[var(--dk-text)] md:text-lg">
              پرفروش‌ترین محصولات
            </h3>
          </div>

          <p className="mt-1 text-[10px] font-medium text-gray-400 md:text-xs">
            محبوب‌ترین انتخاب‌ کاربران
          </p>
        </div>

        <Link
          href="/products?sort=best_selling"
          className="shrink-0 text-[10px] font-semibold md:text-sm"
          style={{ color: "var(--dk-primary)" }}
        >
          مشاهده همه ←
        </Link>
      </div>

      {/* Products Grid */}
      <div className="p-2 md:p-5">
        <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-3">

          {bestSelling.slice(0, 10).map((product, index) => {
            const now = new Date();

            // بررسی معتبر بودن تخفیف از نظر قیمت و تاریخ
            const hasDiscount =
              product.salePrice != null &&
              product.salePrice > 0 &&
              product.salePrice < product.price &&
              (!product.discountStartAt ||
                new Date(product.discountStartAt) <= now) &&
              (!product.discountEndAt ||
                new Date(product.discountEndAt) >= now);

            // قیمت نهایی محصول
            const effectivePrice = hasDiscount
              ? product.salePrice!
              : product.price;

            // درصد تخفیف
            const discountPercent =
              hasDiscount && product.price > 0
                ? Math.round(
                    ((product.price - effectivePrice) /
                      product.price) *
                      100
                  )
                : 0;

            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group relative flex min-w-0 items-center gap-1.5 overflow-hidden rounded-xl border border-[var(--dk-border)] bg-white p-1.5 transition-all duration-300 hover:shadow-md sm:gap-3 sm:p-3"
              >
                {/* Rank */}
                <div className="w-5 shrink-0 text-center sm:w-8">
                  <span className="text-sm font-black text-gray-300 transition-colors group-hover:text-[var(--dk-primary)] sm:text-2xl">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                {/* Product Image */}
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--dk-bg)] sm:h-20 sm:w-20 md:h-24 md:w-24">
                  {product.images?.[0] ? (
                    <img
                      src={mediaUrl(product.images[0])}
                      alt={product.title || ""}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-center text-[9px] text-gray-400">
                      بدون تصویر
                    </div>
                  )}

                  {/* Discount Badge */}
                  {hasDiscount && (
                    <span className="absolute right-0 top-0 rounded-bl-md bg-red-500 px-1 py-0.5 text-[8px] font-bold text-white sm:text-[10px]">
                      {discountPercent}٪
                    </span>
                  )}
                </div>

                {/* Product Info */}
                <div className="flex min-w-0 flex-1 flex-col self-stretch py-0.5">
                  <h4 className="line-clamp-2 text-[10px] font-bold leading-5 text-[var(--dk-text)] transition-colors group-hover:text-[var(--dk-primary)] sm:text-xs md:text-sm">
                    {product.title}
                  </h4>

                  <div className="mt-auto pt-1">
                    {/* Original Price */}
                    {hasDiscount && (
                      <div className="mb-0.5 truncate text-[9px] text-gray-400 line-through sm:text-[10px]">
                        {formatPrice(product.price)}
                      </div>
                    )}

                    {/* Final Price */}
                    <div className="flex min-w-0 flex-wrap items-baseline gap-1">
                      <span className="text-[10px] font-extrabold text-[var(--dk-text)] sm:text-sm">
                        {formatPrice(effectivePrice)}
                      </span>

                      <span className="text-[8px] text-gray-400 sm:text-[10px]">
                        ریال
                      </span>
                    </div>

                    {/* Discount Text */}
                    {hasDiscount && (
                      <div className="mt-1 hidden sm:block">
                        <span className="rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-semibold text-red-500">
                          تخفیف ویژه
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Accent */}
                <div className="absolute bottom-0 right-0 h-0.5 w-0 rounded-full bg-[var(--dk-primary)] transition-all duration-300 group-hover:w-full" />
              </Link>
            );
          })}

        </div>
      </div>
    </div>
  </section>
)}


{siteImages.length > 0 && (
  <section className="dk-container !mt-6 md:!mt-8 pb-6 md:pb-8">
    <div className="space-y-4">
      {siteImages.map((item) => (
        <Link
          key={item.id}
          href={item.link || "#"}
          className="block overflow-hidden rounded-3xl"
        >
          <img
            src={mediaUrl(item.image)}
            alt=""
            className="w-full h-[160px] md:h-[320px] object-cover transition-transform duration-700 hover:scale-[1.02]"
          />
        </Link>
      ))}
    </div>
  </section>
)}



{/* Dynamic Sections */}
{sections.map((sec, i) => (
  <section
    key={sec.categoryId ?? i}
    className="dk-container !mt-6 md:!mt-10 pb-8"
  >
    <div className="relative overflow-hidden rounded-3xl border border-[var(--dk-primary)]/15 bg-gradient-to-br from-white via-white to-[var(--dk-primary)]/5 shadow-[0_8px_30px_rgba(0,0,0,0.05)]">

      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--dk-primary)]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[var(--dk-primary)]/10 blur-3xl" />

      <div className="relative z-10 p-4 md:p-6">

        {/* Header */}
        <div className="mb-5 flex items-center justify-between">

          <div className="flex items-center gap-2.5">

            {/* Icon */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--dk-primary)] to-[var(--dk-primary)] text-white shadow-md shadow-red-200">
              <Icon
                icon="solar:shop-2-bold"
                className="text-lg"
              />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-zinc-900 md:text-lg">
                {sec.title || "جدیدترین محصولات"}
              </h3>

              <p className="mt-0.5 text-[10px] text-zinc-400 md:text-xs">
                مجموعه‌ای از محصولات منتخب فروشگاه
              </p>
            </div>

          </div>

          <Link
            href="/products"
            className="group flex items-center gap-1 rounded-full border border-[var(--dk-primary)]/15 bg-white px-3 py-1.5 text-[10px] font-medium text-[var(--dk-primary)] shadow-sm transition hover:border-[var(--dk-primary)]/30 hover:bg-[var(--dk-primary)]/5 md:px-4 md:py-2 md:text-xs"
          >
            مشاهده همه

            <span className="transition-transform group-hover:-translate-x-0.5">
              ←
            </span>


          </Link>

        </div>


{/* Products */}
<div>
  {!sectionProducts[i] ? (
    /* Loading */
    <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div

          key={n}
          className="
            w-44
            shrink-0
            overflow-hidden
            rounded-2xl
            border
            border-zinc-100
            bg-white
            p-2.5
            shadow-[0_2px_10px_rgba(0,0,0,0.03)]
            md:w-48
          "
        >

          <div className="aspect-square animate-pulse rounded-xl bg-zinc-100" />

          <div className="mt-3 h-3 w-3/4 animate-pulse rounded-full bg-zinc-100" />

          <div className="mt-2 h-3 w-1/2 animate-pulse rounded-full bg-zinc-100" />

          <div className="mt-3 h-4 w-2/5 animate-pulse rounded-full bg-zinc-100" />
        </div>
      ))}
    </div>
  ) : sectionProducts[i].length === 0 ? (
    /* Empty */
    <div className="py-8 text-center text-sm text-zinc-400">
      محصولی برای نمایش وجود ندارد.
    </div>
  ) : (
    /* Products */
<ProductSlider
  products={sectionProducts[i]}
  isWishlisted={isWishlisted}
  toggle={toggle}

/>

  )}
</div>


        {/* Footer */}
        <div className="mt-5 flex items-center justify-center gap-2 border-t border-[var(--dk-primary)]/15/70 pt-4">

          <span className="text-[10px] text-[var(--dk-primary)]">
            ✦
          </span>

          <span className="text-[9px] text-zinc-400 md:text-[10px]">
            محصولات منتخب فروشگاه
          </span>

          <span className="text-[10px] text-[var(--dk-primary)]">
            ✦
          </span>

        </div>

      </div>
    </div>
  </section>
))}




{recommended.length > 0 && (
  <section className="dk-container !mt-12 md:!mt-10 pb-8">

    <div className="relative overflow-hidden rounded-3xl border border-[var(--dk-primary)]/15 bg-gradient-to-br from-white via-white to-[var(--dk-primary)]/5 shadow-[0_8px_30px_rgba(0,0,0,0.05)]">

      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--dk-primary)]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[var(--dk-primary)]/10 blur-3xl" />

      <div className="relative z-10 p-4 md:p-6">

        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2.5">

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--dk-primary)] to-[var(--dk-primary)] text-white shadow-md shadow-red-200">
                ✨
              </div>

              <div>
                <h3 className="text-base font-extrabold text-zinc-900 md:text-lg">
                  پیشنهاد مخصوص شما
                </h3>

                <p className="mt-0.5 text-[10px] text-zinc-400 md:text-xs">
                  محصولاتی که شاید دوست داشته باشید
                </p>
              </div>

            </div>
          </div>

          <Link
            href="/products?sort=top_rated"
            className="group flex items-center gap-1 rounded-full border border-[var(--dk-primary)]/15 bg-white px-3 py-1.5 text-[10px] font-medium text-[var(--dk-primary)] shadow-sm transition hover:border-[var(--dk-primary)]/30 hover:bg-[var(--dk-primary)]/5 md:px-4 md:py-2 md:text-xs"
          >
            مشاهده همه
            <span className="transition-transform group-hover:-translate-x-0.5">
              ←
            </span>
          </Link>
        </div>

        {/* Products */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">

          {recommended.slice(0, 11).map((product, index) => {
            const now = new Date();

            // بررسی اعتبار تخفیف بر اساس تاریخ شروع و پایان
            const hasDiscount =
              product.salePrice != null &&
              product.salePrice > 0 &&
              product.price > 0 &&
              product.salePrice < product.price &&
              (!product.discountStartAt ||
                new Date(product.discountStartAt) <= now) &&
              (!product.discountEndAt ||
                new Date(product.discountEndAt) >= now);

            // قیمت نهایی محصول
            const effectivePrice = hasDiscount
              ? product.salePrice!
              : product.price;

            // درصد تخفیف
            const discountPercent =
              hasDiscount && product.price > 0
                ? Math.round(
                    ((product.price - effectivePrice) /
                      product.price) *
                      100
                  )
                : 0;

            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className={`
                  group relative overflow-hidden rounded-2xl
                  border border-zinc-100
                  bg-white
                  p-2.5
                  shadow-[0_2px_10px_rgba(0,0,0,0.035)]
                  transition-all duration-300
                  hover:-translate-y-1
                  hover:border-[var(--dk-primary)]/15
                  hover:shadow-[0_10px_25px_rgba(220,38,38,0.10)]
                  ${index === 0 ? "md:col-span-2 md:row-span-2 md:p-3" : ""}
                `}
              >

                {/* Discount & Special Offer Badges */}
                {hasDiscount && (
  <div className="absolute right-0 top-0 z-20 rounded-bl-md bg-red-500 px-1 py-0.5 text-[8px] font-bold text-white sm:text-[10px]">
    {discountPercent}٪ تخفیف
  </div>
)}

                {/* Image */}
                <div className="relative aspect-square overflow-hidden rounded-xl bg-zinc-50">
                  <img
                    src={mediaUrl(product.images?.[0])}
                    alt={product.title || ""}
                    className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/[0.03] to-transparent" />
                </div>

                {/* Product title */}
                <h4
                  className={`
                    mt-2 line-clamp-2 leading-5 text-zinc-700
                    transition-colors group-hover:text-[var(--dk-primary)]
                    ${
                      index === 0
                        ? "text-xs font-semibold md:text-sm"
                        : "text-[10px] font-medium"
                    }
                  `}
                >
                  {product.title}
                </h4>

                {/* Price */}
                <div className="mt-2">

                  {hasDiscount ? (
                    <div className="flex flex-wrap items-center gap-1.5">

                      <span
                        className={`
                          font-extrabold text-zinc-900
                          ${index === 0 ? "text-sm md:text-base" : "text-xs"}
                        `}
                      >
                        {formatPrice(effectivePrice)}
                      </span>

                      <span className="text-[8px] text-zinc-400 line-through">
                        {formatPrice(product.price)}
                      </span>

                    </div>
                  ) : (
                    <span
                      className={`
                        font-extrabold text-zinc-900
                        ${index === 0 ? "text-sm md:text-base" : "text-xs"}
                      `}
                    >
                      {formatPrice(product.price)}
                    </span>
                  )}

                  <span className="mr-1 text-[8px] text-zinc-400">
                    ریال
                  </span>

                </div>

                {/* Red accent */}
                <div className="mt-2 h-0.5 w-0 rounded-full bg-gradient-to-r from-[var(--dk-primary)] to-[var(--dk-primary)] transition-all duration-300 group-hover:w-1/3" />

              </Link>
            );
          })}

        </div>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-center gap-2 border-t border-[var(--dk-primary)]/15/70 pt-4">
          <span className="text-[10px] text-[var(--dk-primary)]">
            ✦
          </span>

          <span className="text-[9px] text-zinc-400 md:text-[10px]">
            بر اساس محصولات محبوب و امتیاز کاربران
          </span>

          <span className="text-[10px] text-[var(--dk-primary)]">
            ✦
          </span>
        </div>

      </div>
    </div>
  </section>
)}


      {/* Page Builder Sections */}
      <PageSectionRenderer sections={pageSections} />

      {/* Store Features */}
<section className="dk-container !mt-16 md:!mt-4 pb-6 md:pb-8">
  <div className="dk-card overflow-hidden border border-[var(--dk-border)] shadow-sm">
    <div className="grid grid-cols-2 md:grid-cols-3 divide-x divide-y md:divide-y-0 divide-[var(--dk-border)] rtl:divide-x-reverse">

      {[
        {
          icon: faBook,
          title: "ارسال سریع",
          desc: "به سراسر کشور",
        },
        {
          icon: faBook,
          title: "پرداخت امن",
          desc: "با درگاه معتبر و مطمئن",
        },

        {
          icon: faMobile,
          title: "پشتیبانی",
          desc: "همیشه همراه شما هستیم",
        },
      ].map((item, index) => (
        <div
          key={index}
          className="
            group relative
            flex items-center gap-3 md:gap-4
            p-4 md:p-6
            transition-all duration-300
            hover:bg-[var(--dk-bg)]
          "
        >
          {/* Icon */}
          <div
            className="
              relative
              w-11 h-11 md:w-13 md:h-13
              shrink-0
              rounded-2xl
              bg-[var(--dk-bg)]
              text-[var(--dk-primary)]
              flex items-center justify-center
              transition-all duration-300
              group-hover:bg-[var(--dk-primary)]
              group-hover:text-white
              group-hover:scale-105
              group-hover:shadow-lg
            "
          >
            <FontAwesomeIcon
              icon={item.icon}
              className="w-5 h-5 md:w-[21px] md:h-[21px]"
            />

            {/* Small glow */}
            <span
              className="
                absolute inset-0
                rounded-2xl
                opacity-0
                group-hover:opacity-20
                bg-[var(--dk-primary)]
                blur-md
                transition-opacity duration-300
              "
            />
          </div>

          {/* Text */}
          <div className="min-w-0">
            <h4
              className="
                font-bold
                text-xs md:text-sm
                text-[var(--dk-text)]
                transition-colors duration-300
                group-hover:text-[var(--dk-primary)]
              "
            >
              {item.title}
            </h4>

            <p
              className="
                text-[10px] md:text-xs
                text-[var(--dk-text-light)]
                mt-1.5
                leading-5
              "
            >
              {item.desc}
            </p>
          </div>

          {/* Hover indicator */}
          <span
            className="
              absolute bottom-0 right-0 left-0
              h-0.5
              bg-[var(--dk-primary)]
              scale-x-0
              group-hover:scale-x-100
              transition-transform duration-300
              origin-center
            "
          />
        </div>
      ))}

    </div>
  </div>
</section>

      {/* Popup Manager */}
      <PopupManager />


    </>
  );
}
