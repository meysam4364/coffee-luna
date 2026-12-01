import type { Metadata } from "next";
import CategoriesClient from "./CategoriesClient";

export const metadata: Metadata = {

  description:
    "دسته‌بندی محصولات مشاهده کنید و محصول موردنظر خود را پیدا کنید.",
};

export default function CategoriesPage() {
  return <CategoriesClient />;
}
