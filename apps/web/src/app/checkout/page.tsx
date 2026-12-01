"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import Header from "@/components/Header";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHome,
  faBriefcase,
  faMapMarkerAlt,
  faStar,
  faPlus,
  faPhone,
  faExclamationTriangle,
} from "@fortawesome/free-solid-svg-icons";
import { provinces } from "@/lib/iran-provinces";



interface Address {
  id: number;
  title: string;
  receiverName: string;
  phone: string;
  province: string;
  city: string;
  addressText: string;
  postalCode: string;
  isDefault: boolean;
}

const emptyAddressForm = {
  title: "خانه",
  receiverName: "",
  phone: "",
  province: "",
  city: "",
  addressText: "",
  postalCode: "",
  isDefault: false,
};


function allocateCouponDiscount(
  rows: { amount: number }[],
  discount: number,
): number[] {
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  if (total <= 0 || discount <= 0) {
    return rows.map(() => 0);
  }

  const safeDiscount = Math.min(Math.round(discount), total);

  const allocations = rows.map((row, index) => {
    const exact = (safeDiscount * row.amount) / total;

    return {
      index,
      amount: Math.floor(exact),
      remainder: exact - Math.floor(exact),
    };
  });

  let remaining =
    safeDiscount -
    allocations.reduce((sum, row) => sum + row.amount, 0);

  const sorted = [...allocations].sort(
    (a, b) => b.remainder - a.remainder,
  );

  for (let i = 0; i < remaining; i++) {
    allocations[sorted[i].index].amount++;
  }

  return allocations
    .sort((a, b) => a.index - b.index)
    .map((row) => row.amount);
}


export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const [mounted, setMounted] = useState(false);

  const [couponCode, setCouponCode] = useState("");
 const [discount, setDiscount] = useState(0);
const [couponMsg, setCouponMsg] = useState("");

const couponRows = items.map((item) => ({
  amount: Math.round(
    (item.couponBasePrice ?? item.price) * item.quantity,
  ),
}));

const couponAllocations = allocateCouponDiscount(
  couponRows,
  discount,
);

const taxableAmount = Math.max(
  0,
  Math.round(subtotal) - Math.min(discount, Math.round(subtotal)),
);

const taxAmount = items.reduce((sum, item, index) => {
  const itemBase = couponRows[index].amount;
  const itemDiscount = couponAllocations[index];

  const itemTaxableAmount = Math.max(
    0,
    itemBase - itemDiscount,
  );

  const itemTaxPercent = Number(item.taxPercent);

  return (
    sum +
    Math.round((itemTaxableAmount * itemTaxPercent) / 100)
  );
}, 0);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [shippingCost, setShippingCost] = useState<number | null>(null);
  const [shippingRateLoading, setShippingRateLoading] = useState(false);
  const [shippingRateError, setShippingRateError] = useState("");
  const [shippingRateActive, setShippingRateActive] = useState(false);

  const [orderResult, setOrderResult] = useState<{
    id: number;
    orderNumber: string;
    total: number;
    paymentStatus: string;
    paymentUrl?: string;
  } | null>(null);

  const [paymentGateways, setPaymentGateways] = useState<
    { id: string; name: string; icon?: string }[]
  >([]);
  const [selectedGateway, setSelectedGateway] = useState("zarinpal");
  const [useWallet, setUseWallet] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [storeRules, setStoreRules] = useState("");
const [showRulesModal, setShowRulesModal] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState(emptyAddressForm);
  const [addressSaving, setAddressSaving] = useState(false);

  // Auth + profile gate
  const [authChecking, setAuthChecking] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [needsPhone, setNeedsPhone] = useState(false);
  const [needsAddress, setNeedsAddress] = useState(false);
  const [phoneForm, setPhoneForm] = useState("");
  const [phoneSaving, setPhoneSaving] = useState(false);
 const testPaymentEnabled = paymentGateways.some(
  (gw) => gw.id === "TEST",
);

const availablePaymentGateways = paymentGateways;

  const titleIcons: Record<string, any> = {
    خانه: faHome,
    "محل کار": faBriefcase,
    سایر: faMapMarkerAlt,
  };
  const titleColors: Record<string, string> = {
    خانه: "bg-blue-100 text-blue-600",
    "محل کار": "bg-purple-100 text-purple-600",
    سایر: "bg-gray-100 text-gray-600",
  };

  useEffect(() => {
  if (!loading && items.length === 0) {
    router.push("/cart");
  }
}, [loading, items.length, router]);

  useEffect(() => {
    setMounted(true);
  }, []);

 useEffect(() => {
  api
    .get<{ id: string; name: string }[]>("/payments/gateways")
    .then((gateways) => {
      console.log("=== PAYMENT GATEWAYS ===");
      console.log(gateways);

      setPaymentGateways(gateways);

      if (gateways.length > 0) {
        setSelectedGateway(gateways[0].id);
      }
    })
    .catch((err) => {
      console.error("=== PAYMENT GATEWAYS ERROR ===");
      console.error(err);
    });
}, []);

useEffect(() => {
  api
    .get<Record<string, string>>("/settings")
    .then((settings) => {
      setStoreRules(settings.store_rules || "");
    })
    .catch((err) => {
      console.error("خطا در دریافت قوانین فروشگاه:", err);
    });
}, []);


  // Auth + profile gate
useEffect(() => {
  let cancelled = false;

  api
    .get<any>("/auth/me")
    .then(async (response) => {
      if (cancelled) return;

      const u = response?.user ?? response;

      setUserProfile(u);
      setNeedsPhone(!u.phone);
      setPhoneForm(u.phone || "");

      if (u.phone) {
        try {
          const addrs = await api.get<Address[]>("/addresses");

          if (cancelled) return;

          setAddresses(addrs);
          const def = addrs.find((a) => a.isDefault);

          if (def) setSelectedAddressId(def.id);

          setNeedsAddress(addrs.length === 0);
        } catch {
          if (!cancelled) setNeedsAddress(true);
        }
      } else {
        setNeedsAddress(false);
      }
    })
    .catch(() => {
      if (!cancelled) setUserProfile(null);
    })
    .finally(() => {
      if (!cancelled) setAuthChecking(false);
    });

  return () => {
    cancelled = true;
  };
}, []);

  const totalWeight = items.reduce(
    (sum, item) => sum + (item.weight ?? 0) * item.quantity,
    0,
  );

  useEffect(() => {
    if (selectedAddressId === null) {
      setShippingCost(null);
      setShippingRateActive(false);
      setShippingRateError("");
      setShippingRateLoading(false);
      return;
    }

    const selectedAddress = addresses.find(
      (address) => address.id === selectedAddressId,
    );

    if (!selectedAddress) {
      setShippingCost(null);
      setShippingRateActive(false);
      setShippingRateError("آدرس انتخاب‌شده معتبر نیست.");
      setShippingRateLoading(false);
      return;
    }

    let cancelled = false;

    const loadShippingRates = async () => {
      setShippingRateLoading(true);
      setShippingCost(null);
      setShippingRateActive(false);
      setShippingRateError("");

      try {
        const [provinceRate, weightConfig] = await Promise.all([
          api.get<{
            province: string;
            price: number;
            isActive: boolean;
            configured?: boolean;
          }>(
            `/shipping/province-rates/${encodeURIComponent(selectedAddress.province)}`,
          ),

          api.get<{
            success: boolean;
            value: number;
          }>("/site-config/shipping-weight-cost"),
        ]);

        if (cancelled) return;

        const provinceBasePrice = Number(provinceRate.price);
        const globalWeightCost = Number(weightConfig.value);

        if (
          !Number.isFinite(provinceBasePrice) ||
          provinceBasePrice < 0
        ) {
          throw new Error("مبلغ تعرفه استان معتبر نیست.");
        }

        if (
          !Number.isSafeInteger(globalWeightCost) ||
          globalWeightCost < 0
        ) {
          throw new Error("نرخ سراسری هزینه وزن معتبر نیست.");
        }

        // محاسبه هزینه وزن با فرمول سیستم قدیمی
        const weightShippingCost =
          Math.ceil(totalWeight / 1000) * globalWeightCost;

        // مجموع تعرفه پایه استان و هزینه وزن
        const finalShippingCost =
          provinceBasePrice + weightShippingCost;

        setShippingCost(finalShippingCost);
        setShippingRateActive(provinceRate.isActive === true);
      } catch (error: any) {
        if (cancelled) return;

        setShippingCost(null);
        setShippingRateActive(false);
        setShippingRateError(
          error?.message || "دریافت اطلاعات هزینه ارسال ناموفق بود.",
        );
      } finally {
        if (!cancelled) {
          setShippingRateLoading(false);
        }
      }
    };

    loadShippingRates();

    return () => {
      cancelled = true;
    };
  }, [selectedAddressId, addresses, totalWeight]);

const handleCoupon = async () => {
  const code = couponCode.trim();

  if (!code) {
    setDiscount(0);
    setCouponMsg("لطفاً کد تخفیف را وارد کنید");
    return;
  }

  try {
    const result = await api.get<{
      valid: boolean;
      discount: number;
      message?: string;
    }>(
      `/coupons/validate?code=${encodeURIComponent(code)}&subtotal=${subtotal}`
    );

    if (result.valid) {
  const roundedDiscount = Math.round(result.discount);

  setDiscount(roundedDiscount);

  setCouponMsg(
    `کد تخفیف با موفقیت اعمال شد؛ مبلغ تخفیف: ${roundedDiscount.toLocaleString("fa-IR")} ریال`
  );
} else {
  setDiscount(0);
  setCouponMsg(result.message || "کد تخفیف معتبر نیست");
}
  } catch (error) {
  setDiscount(0);

  let message = "خطا در اعمال کد تخفیف";

  if (error instanceof Error) {
    message = error.message;

    const jsonStart = message.indexOf("{");

    if (jsonStart !== -1) {
      try {
        const parsed = JSON.parse(message.slice(jsonStart));
        message = Array.isArray(parsed.message)
          ? parsed.message.join("، ")
          : parsed.message || message;
      } catch {
        // پیام اصلی حفظ شود
      }
    }
  }

  setCouponMsg(message);
}
};

 const payableShippingCost =
  shippingRateActive ? (shippingCost ?? 0) : 0;

// مبلغ نهایی = کالاها - تخفیف کوپن + مالیات + ارسال قابل پرداخت
const total = Math.round(
  taxableAmount + taxAmount + payableShippingCost
);

  const handleAddressFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAddressSaving(true);
    try {
      const created = await api.post<Address>("/addresses", addressForm);
      setAddresses((prev) => [...prev, created]);
      setSelectedAddressId(created.id);
      setShowAddressForm(false);
      setAddressForm(emptyAddressForm);
      setNeedsAddress(false);
    } catch (err: any) {
      alert(err.message || "خطا");
    } finally {
      setAddressSaving(false);
    }
  };

  const gateway = String(selectedGateway ?? "").trim().toUpperCase();

  const selectedProvinceCities = addressForm.province
    ? provinces.find((p) => p.name === addressForm.province)?.cities || []
    : [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      alert("لطفاً قوانین و مقررات را تأیید کنید");
      return;
    }
    if (selectedAddressId === null) {
  alert("لطفاً ابتدا آدرس تحویل سفارش را انتخاب کنید.");
  return;
}

if (
  shippingRateLoading ||
  shippingCost === null ||
  shippingRateError
) {
  alert("اطلاعات ارسال استان آدرس انتخاب‌شده مشخص نیست.");
  return;
}
    setLoading(true);
    try {

      const order = await api.post<{
        id: number;
        orderNumber: string;
        total: number;
        paymentStatus: string;
      }>("/orders", {
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        addressId: selectedAddressId,
        couponCode: couponCode || undefined,
        notes,
        paymentMethod: selectedGateway,
        useWallet,
        agreedToTerms,
      });

      if (order.paymentStatus === "paid") {
        setOrderResult({ ...order, paymentUrl: undefined });
        clearCart();
        return;
      }


const gateway = String(selectedGateway ?? "")
  .trim()
  .toUpperCase();

if (gateway === "TEST") {
  const payment = await api.post(
    `/orders/${order.id}/pay`,
    {
      paymentMethod: "TEST",
    },
  );

  const paymentData = (payment as any)?.data ?? payment;

  if (paymentData?.success) {
    setOrderResult({
      ...order,
      paymentUrl: undefined,
    });

    clearCart();
    return;
  }

  throw new Error("پرداخت تستی انجام نشد");

} else if (gateway === "COD") {
  try {
    const payment = await api.post(
      `/orders/${order.id}/pay`,
      {
        paymentMethod: "COD",
      },
    );

    const paymentData = (payment as any)?.data ?? payment;

    if (
      paymentData?.success === true ||
      paymentData?.success === "true" ||
      paymentData?.success === 1
    ) {
      setOrderResult({
        ...order,
        paymentUrl: undefined,
      });

      clearCart();
      return;
    }

    throw new Error("پاسخ COD موفق نبود");

  } catch (error: any) {
    throw new Error(
      error?.response?.data?.message ||
      error?.message ||
      "خطا در ثبت پرداخت در محل"
    );
  }

} else {
  const payment = await api.post(
    `/payments/request/${order.id}`,
    {
      gateway: selectedGateway,
    },
  );

  const paymentData = (payment as any)?.data ?? payment;

  if (
    paymentData?.paymentUrl &&
    typeof window !== "undefined"
  ) {
    clearCart();
    window.location.href = paymentData.paymentUrl;
    return;
  }

  throw new Error("دریافت لینک پرداخت ناموفق بود");
}
    } catch (err: any) {
      alert(err.message || "خطا در ثبت سفارش");
    } finally {
      setLoading(false);
    }
  };

  if (orderResult) {
    return (
      <>

        <div className="dk-container py-16">
          <div className="max-w-md mx-auto text-center dk-card p-8">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-2">سفارش با موفقیت ثبت شد</h2>
            <p className="text-sm text-[var(--dk-text-light)] mb-2">
              شماره سفارش: {orderResult.orderNumber}
            </p>
            <p className="text-2xl font-bold text-[var(--dk-primary)] mb-6">
              {orderResult.total.toLocaleString("fa-IR")} ریال
            </p>
            {orderResult.paymentUrl && (
              <p className="text-sm text-[var(--dk-primary)] mb-4">
                <a href={orderResult.paymentUrl} className="underline">
                  پرداخت آنلاین
                </a>
              </p>
            )}
            <Link
              href="/products"
              className="dk-btn-primary inline-block text-sm"
            >
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (!userProfile && !authChecking) {
    return (
      <>

        <div className="dk-container py-16">
          <div className="max-w-sm mx-auto text-center dk-card p-8">
            <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
              <FontAwesomeIcon
                icon={faExclamationTriangle}
                className="w-8 h-8 text-orange-500"
              />
            </div>
            <h2 className="text-xl font-bold mb-2">لطفاً وارد شوید</h2>
            <p className="text-sm text-[var(--dk-text-light)] mb-6">
              برای ادامه فرایند خرید باید وارد حساب کاربری خود شوید
            </p>
            <Link
              href="/auth/login"
              className="dk-btn-primary inline-block text-sm mb-3 w-full text-center"
            >
              ورود
            </Link>
            <Link
              href="/auth/register"
              className="block text-sm"
              style={{ color: "var(--dk-primary)" }}
            >
              ثبت‌نام
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (needsPhone && userProfile) {
    const savePhone = async () => {
      setPhoneSaving(true);
      try {
        await api.put("/auth/profile", { phone: phoneForm });
        setUserProfile({ ...userProfile, phone: phoneForm });
        setNeedsPhone(false);
        api
          .get<Address[]>("/addresses")
          .then((addrs) => {
            setAddresses(addrs);
            const def = addrs.find((a) => a.isDefault);
            if (def) setSelectedAddressId(def.id);
            setNeedsAddress(addrs.length === 0);
          })
          .catch(() => setNeedsAddress(true));
      } catch {
        alert("خطا در ذخیره شماره");
      } finally {
        setPhoneSaving(false);
      }
    };
    return (
      <>

        <div className="dk-container py-16">
          <div className="max-w-sm mx-auto dk-card p-6">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
                <FontAwesomeIcon
                  icon={faPhone}
                  className="w-5 h-5 text-blue-500"
                />
              </div>
              <h2 className="text-lg font-bold mb-1">ثبت شماره موبایل</h2>
              <p className="text-sm text-[var(--dk-text-light)]">
                برای ادامه خرید شماره موبایل خود را وارد کنید
              </p>
            </div>
            <div className="space-y-4">
              <input
                type="tel"
                
                value={phoneForm}
                onChange={(e) => setPhoneForm(e.target.value)}
                placeholder="شماره موبایل"
                className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
              />
              <button
                onClick={savePhone}
                disabled={phoneSaving || !phoneForm}
                className="w-full dk-btn-primary text-sm disabled:opacity-50"
              >
                {phoneSaving ? "در حال ذخیره..." : "تأیید شماره"}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (needsAddress && userProfile && !needsPhone) {
    return (
      <>

        <div className="dk-container py-12">
          <div className="max-w-md mx-auto dk-card p-6">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-3">
                <FontAwesomeIcon
                  icon={faHome}
                  className="w-5 h-5 text-purple-500"
                />
              </div>
              <h2 className="text-lg font-bold mb-1">ثبت آدرس</h2>
              <p className="text-sm text-[var(--dk-text-light)]">
                برای ادامه خرید یک آدرس ثبت کنید
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium mb-1 block">عنوان</label>
                <select
                  value={addressForm.title}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, title: e.target.value })
                  }
                  className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                >
                  <option value="خانه">خانه</option>
                  <option value="محل کار">محل کار</option>
                  <option value="سایر">سایر</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1 block">
                    نام دریافت‌کننده
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.receiverName}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        receiverName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block">
                    شماره تماس
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, phone: e.target.value })
                    }
                    className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1 block">
                    استان
                  </label>
                  <select
                    required
                    value={addressForm.province}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        province: e.target.value,
                        city: "",
                      })
                    }
                    className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                  >
                    <option value="">انتخاب استان</option>
                    {provinces.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block">شهر</label>
                  <select
                    required
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    disabled={!addressForm.province}
                    className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)] disabled:opacity-50"
                  >
                    <option value="">انتخاب شهر</option>
                    {selectedProvinceCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">
                  کد پستی
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.postalCode}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      postalCode: e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">آدرس</label>
                <textarea
                  required
                  value={addressForm.addressText}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      addressText: e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                  rows={2}
                />
              </div>
              <button
                type="button"
                onClick={handleAddressFormSubmit}
                disabled={addressSaving}
                className="w-full dk-btn-primary text-sm disabled:opacity-50"
              >
                {addressSaving ? "در حال ذخیره..." : "ذخیره آدرس"}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }


  return (
    <>

      {authChecking && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin"
            style={{
              borderColor: "var(--dk-primary)",
              borderTopColor: "transparent",
            }}
          />
        </div>
      )}
      {!authChecking && (
        <div className="dk-container py-6">
          <nav className="text-xs text-[var(--dk-text-light)] mb-5">
            <Link href="/" className="hover:text-[var(--dk-primary)]">
              خانه
            </Link>
            <span className="mx-1.5">/</span>
            <Link href="/cart" className="hover:text-[var(--dk-primary)]">
              سبد خرید
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-[var(--dk-text)]">تسویه حساب</span>
          </nav>

          <h1 className="text-xl font-bold mb-6">تسویه حساب</h1>

          <form onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                {/* Address */}
                <div className="dk-card p-5">
                  <h3 className="font-bold text-sm mb-4">آدرس تحویل</h3>
                  {addresses.length > 0 && (
                    <div className="space-y-3 mb-4">
                      {addresses.map((addr) => (
                        <label
                          key={addr.id}
                          className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                            selectedAddressId === addr.id
                              ? "border-[var(--dk-primary)] bg-[var(--dk-bg)]"
                              : "border-[var(--dk-border)] hover:bg-[var(--dk-bg)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="address"
                            value={addr.id}
                            checked={selectedAddressId === addr.id}
                            onChange={() => setSelectedAddressId(addr.id)}
                            className="accent-[var(--dk-primary)] mt-0.5"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${titleColors[addr.title] || "bg-gray-100 text-gray-600"}`}
                              >
                                <FontAwesomeIcon
                                  icon={
                                    titleIcons[addr.title] || faMapMarkerAlt
                                  }
                                  className="w-3 h-3"
                                />
                                {addr.title}
                              </span>
                              {addr.isDefault && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--dk-primary)]">
                                  <FontAwesomeIcon
                                    icon={faStar}
                                    className="w-3 h-3"
                                  />
                                  پیش‌فرض
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium">
                              {addr.receiverName} | {addr.phone}
                            </p>
                            <p className="text-xs text-[var(--dk-text-light)] line-clamp-2">
                              {addr.province}، {addr.city} — {addr.addressText}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowAddressForm(!showAddressForm)}
                    className="flex items-center gap-1 text-sm text-[var(--dk-primary)] font-medium"
                  >
                    <FontAwesomeIcon icon={faPlus} className="w-3 h-3" />
                    {showAddressForm ? "بستن فرم" : "افزودن آدرس جدید"}
                  </button>

                  {showAddressForm && (
                    <div className="mt-4 border-t border-[var(--dk-border)] pt-4">
                      <h4 className="text-sm font-medium mb-3">آدرس جدید</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium mb-1 block">
                            عنوان
                          </label>
                          <select
                            value={addressForm.title}
                            onChange={(e) =>
                              setAddressForm({
                                ...addressForm,
                                title: e.target.value,
                              })
                            }
                            className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                          >
                            <option value="خانه">خانه</option>
                            <option value="محل کار">محل کار</option>
                            <option value="سایر">سایر</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium mb-1 block">
                              نام دریافت‌کننده
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.receiverName}
                              onChange={(e) =>
                                setAddressForm({
                                  ...addressForm,
                                  receiverName: e.target.value,
                                })
                              }
                              className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium mb-1 block">
                              شماره تماس
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.phone}
                              onChange={(e) =>
                                setAddressForm({
                                  ...addressForm,
                                  phone: e.target.value,
                                })
                              }
                              className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium mb-1 block">
                              استان
                            </label>
                            <select
                              required
                              value={addressForm.province}
                              onChange={(e) =>
                                setAddressForm({
                                  ...addressForm,
                                  province: e.target.value,
                                  city: "",
                                })
                              }
                              className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                            >
                              <option value="">انتخاب استان</option>
                              {provinces.map((p) => (
                                <option key={p.id} value={p.name}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium mb-1 block">
                              شهر
                            </label>
                            <select
                              required
                              value={addressForm.city}
                              onChange={(e) =>
                                setAddressForm({
                                  ...addressForm,
                                  city: e.target.value,
                                })
                              }
                              disabled={!addressForm.province}
                              className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)] disabled:opacity-50"
                            >
                              <option value="">انتخاب شهر</option>
                              {selectedProvinceCities.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium mb-1 block">
                            کد پستی
                          </label>
                          <input
                            type="text"
                            required
                            value={addressForm.postalCode}
                            onChange={(e) =>
                              setAddressForm({
                                ...addressForm,
                                postalCode: e.target.value,
                              })
                            }
                            className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium mb-1 block">
                            آدرس
                          </label>
                          <textarea
                            required
                            value={addressForm.addressText}
                            onChange={(e) =>
                              setAddressForm({
                                ...addressForm,
                                addressText: e.target.value,
                              })
                            }
                            className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                            rows={2}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAddressFormSubmit}
                          disabled={addressSaving}
                          className="dk-btn-primary text-sm disabled:opacity-50"
                        >
                          {addressSaving ? "در حال ذخیره..." : "ذخیره آدرس"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

               {/* Shipping by province */}
<div className="dk-card p-5">
  <h3 className="font-bold text-sm mb-3">
    هزینه ارسال
  </h3>

  {!selectedAddressId ? (
    <p className="text-sm text-amber-600">
      ابتدا آدرس تحویل سفارش را انتخاب کنید.
    </p>
  ) : shippingRateLoading ? (
    <p className="text-sm text-[var(--dk-text-light)]">
      در حال دریافت اطلاعات ارسال...
    </p>
  ) : shippingRateError ? (
    <p className="text-sm text-red-500">
      {shippingRateError}
    </p>
  ) : shippingRateActive ? (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-[var(--dk-text-light)]">
        هزینه ارسال به استان{" "}
        {addresses.find((a) => a.id === selectedAddressId)?.province}
      </span>

      <span className="text-sm font-bold">
        {shippingCost === 0
          ? "رایگان"
          : `${shippingCost?.toLocaleString("fa-IR")} ریال`}
      </span>
    </div>
  ) : (
    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
      <p className="text-sm font-bold text-amber-800">
        پس‌کرایه
      </p>
      <p className="text-xs text-amber-700 mt-1 leading-6">
        هزینه ارسال هنگام تحویل توسط پست دریافت می‌شود.
      </p>
    </div>
  )}
</div>

                {/* Coupon */}
                <div className="dk-card p-5">
                  <h3 className="font-bold text-sm mb-3">کد تخفیف</h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="کد تخفیف را وارد کنید"
                      className="flex-1 rounded-xl bg-[var(--dk-bg)] px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                    />
                    <button
                      type="button"
                      onClick={handleCoupon}
                      className="px-5 py-2.5 rounded-xl border text-sm font-medium hover:bg-[var(--dk-bg)]"
                    >
                      اعمال
                    </button>
                  </div>
                  {couponMsg && (
                    <p
                      className={`text-sm mt-2 ${discount > 0 ? "text-green-600" : "text-red-500"}`}
                    >
                      {couponMsg}
                    </p>
                  )}
                </div>

                {/* Notes */}
                <div className="dk-card p-5">
                  <h3 className="font-bold text-sm mb-3">توضیحات (اختیاری)</h3>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="توضیحات خود را وارد کنید..."
                    className="w-full rounded-xl bg-[var(--dk-bg)] px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[var(--dk-primary)]"
                    rows={3}
                  />
                </div>
              </div>

              {/* Summary */}
              <div>
                <div className="dk-card p-5 space-y-4 sticky top-24">
                  <h3 className="font-bold text-sm">خلاصه سفارش</h3>

                  <div className="space-y-2 text-sm">
                    {items.map((item) => (
                      <div
                        key={`${item.productId}-${item.variantId || ""}`}
                        className="flex justify-between"
                      >
                        <div className="min-w-0">
                          <span className="text-[var(--dk-text-light)] line-clamp-1">
                            {item.title} × {item.quantity}
                          </span>
                          {item.variantName && (
                            <span className="text-[10px] text-[var(--dk-text-light)] block">
                              {item.variantName}
                            </span>
                          )}
                        </div>
                        <span className="font-medium shrink-0 mr-2">
                          {(item.price * item.quantity).toLocaleString("fa-IR")} ریال
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[var(--dk-border)] pt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[var(--dk-text-light)]">
                        زیرمجموع
                      </span>
                      <span className="text-left text-xs font-medium">{subtotal.toLocaleString("fa-IR")} ریال</span>
                    </div>
                    <div className="flex justify-between gap-3">
  <span className="text-[var(--dk-text-light)]">
    حمل و نقل
  </span>

  <span className="text-left text-xs font-medium">
    {shippingRateLoading
      ? "در حال محاسبه..."
      : shippingRateError || shippingCost === null
        ? "نامشخص"
        : !shippingRateActive
          ? "پس‌کرایه"
          : shippingCost === 0
            ? "رایگان"
            : `${shippingCost.toLocaleString("fa-IR")} ریال`}
  </span>
</div>
                    {taxAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[var(--dk-text-light)]">
                          مالیات بر ارزش افزوده
                        </span>
                        <span>{taxAmount.toLocaleString("fa-IR")} ریال</span>
                      </div>
                    )}
                    {discount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>تخفیف</span>
                        <span>−{discount.toLocaleString("fa-IR")} ریال</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-[var(--dk-border)] pt-3 flex items-center justify-between">
                    <span className="font-bold">مجموع</span>
                    <span
                      className="text-xl font-bold"
                      style={{ color: "var(--dk-primary)" }}
                    >
                      {total.toLocaleString("fa-IR")} ریال
                    </span>
                  </div>

                  {/* Payment method */}

<div className="border-t border-[var(--dk-border)] pt-3 space-y-2">
  <h3 className="text-xs font-bold">
    روش پرداخت
  </h3>

  <div className="space-y-2">
    {availablePaymentGateways.map((gw) => (
      <label
        key={gw.id}
        className={`flex items-center gap-2 rounded-xl border p-3 cursor-pointer transition ${
          selectedGateway === gw.id
            ? "border-[var(--dk-primary)] bg-[var(--dk-bg)]"
            : "border-[var(--dk-border)]"
        }`}
      >
        <input
          type="radio"
          name="gateway"
          value={gw.id}
          checked={selectedGateway === gw.id}
          onChange={() => setSelectedGateway(gw.id)}
          className="accent-[var(--dk-primary)]"
        />

        <span className="text-xs">
          {gw.name}
        </span>
      </label>
    ))}
  </div>
</div>

                  {/* Wallet */}
                  {walletBalance > 0 && (
                    <div className="border-t border-[var(--dk-border)] pt-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useWallet}
                          onChange={(e) => setUseWallet(e.target.checked)}
                          className="accent-[var(--dk-primary)]"
                        />
                        <span className="text-xs">
                          استفاده از کیف پول ({walletBalance.toLocaleString("fa-IR")}{" "}
                          ریال)
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Agree to terms */}
                  <div className="border-t border-[var(--dk-border)] pt-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
  type="checkbox"
  checked={agreedToTerms}
  onChange={(e) => setAgreedToTerms(e.target.checked)}
  onInvalid={(e) =>
    e.currentTarget.setCustomValidity("لطفاً ابتدا قوانین و مقررات را بپذیرید")
  }
  onChangeCapture={(e) => e.currentTarget.setCustomValidity("")}
  className="accent-[var(--dk-primary)]"
  required
/>
                      <span className="text-xs">
  قوانین و مقررات را می‌پذیرم
  {storeRules.trim() && (
    <>
    {showRulesModal && (
  <div
    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4"
    onClick={() => setShowRulesModal(false)}
  >
    <div
      className="w-full max-w-lg max-h-[80vh] overflow-hidden rounded-xl bg-white shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="font-bold text-base">
          قوانین و مقررات فروشگاه
        </h2>

        <button
          type="button"
          onClick={() => setShowRulesModal(false)}
          className="text-xl text-gray-500"
        >
          ×
        </button>
      </div>

      <div className="overflow-y-auto p-4 text-sm leading-8 whitespace-pre-wrap text-gray-700">
        {storeRules}
      </div>

      <div className="border-t p-3">
        <button
          type="button"
          onClick={() => setShowRulesModal(false)}
          className="w-full dk-btn-primary text-sm"
        >
          بستن
        </button>
      </div>
    </div>
  </div>
)}
      {" "}
      <button
        type="button"
        onClick={() => setShowRulesModal(true)}
        className="text-[var(--dk-primary)] underline"
      >
        (مشاهده قوانین و مقررات)
      </button>
    </>
  )}
</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={
  loading ||
  !selectedAddressId ||
  shippingRateLoading ||
  shippingCost === null ||
  !!shippingRateError
}
                    className="w-full dk-btn-primary text-center text-sm disabled:opacity-50"
                  >
                    {loading ? "در حال ثبت سفارش..." : "ثبت سفارش"}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
