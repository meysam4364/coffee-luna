"use client";

import { useEffect, useState, useCallback } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { mediaUrl } from "@/lib/media";

interface TabItem {
  id: string;
  label: string;
  icon: string;
}

const tabs: TabItem[] = [
  { id: "general", label: "عمومی", icon: "tabler:building-store" },
  { id: "sales", label: "فروش", icon: "tabler:shopping-cart" },
  { id: "payment", label: "پرداخت", icon: "tabler:credit-card" },
  { id: "shipping", label: "ارسال", icon: "tabler:truck-delivery" },
  { id: "tax", label: "مالیات و فاکتور", icon: "tabler:file-invoice" },
  { id: "notifications", label: "پیامک و ایمیل", icon: "tabler:mail" },
  { id: "account", label: "حساب کاربری", icon: "tabler:user-circle" },
  { id: "colors", label: "رنگ‌بندی", icon: "tabler:palette" },
  { id: "advanced", label: "پیشرفته", icon: "tabler:settings" },
  { id: "bale", label: "بله", icon: "tabler:message-circle" },
];

interface FormData {
  // General

  testPayment: string;
  storeRules: string;
  zarinpalCodeHesabJari: string;
  walletCodeHesabJari: string;
  shopName: string;
  shopLogo: string;
  shopFavicon: string;
  shopDescription: string;
  siteName: string;
  siteDescription: string;
  currency: string;
  timezone: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  socialInstagram: string;
  socialTelegram: string;
  socialWhatsapp: string;
  socialBale: string;
socialRubika: string;
  maintenanceMode: string;
  maintenanceMessage: string;
  // Sales
  minOrderAmount: string;
  maxOrderAmount: string;
  stockWarningThreshold: string;
  cartHoldMinutes: string;
  allowBackorder: string;
  showOutOfStock: string;
  defaultUnit: string;
  // Payment
  zarinpalMerchant: string;
  zibalMerchant: string;
  cashOnDelivery: string;
  walletPayment: string;
  minCartForZarinpal: string;
  minCartForCOD: string;
  minCartForWallet: string;
  // Shipping
  defaultShipping: string;
  freeShippingThreshold: string;
  shippingMethods: string;
  shippingPostDelay: string;
  shippingExpressDelay: string;
  shippingPeykDelay: string;
  // Tax
  taxPercent: string;
  companyName: string;
  companyEconomicCode: string;
  companyRegistrationNumber: string;
  invoiceHeader: string;
  invoiceFooter: string;

  // SMS & Email
  smsProvider: string;
  smsApiKey: string;
  melipayamakUsername: string;
  melipayamakPassword: string;
  melipayamakFrom: string;
  melipayamakOtpBodyId: string;
  orderSmsTemplate: string;
  loginSmsTemplate: string;

  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  notifyOrderConfirm: string;
  notifyOrderShipped: string;
  notifyOrderDelivered: string;
  notifyLoginOtp: string;
  notifyWalletChange: string;
  // Account
  nationalIdRequired: string;
  otpLoginEnabled: string;
  autoApproveComments: string;
  passwordMinLength: string;
  passwordRequireSpecial: string;
  maxUploadSize: string;
  maxUploadCount: string;
  // Colors
  colorPrimary: string;
  colorSecondary: string;
  colorText: string;
  colorBg: string;
  colorMuted: string;
  colorSuccess: string;
  colorError: string;
  colorWarning: string;
  // Advanced
  robotsTxt: string;
  cacheEnabled: string;
}

const defaults: FormData = {
  storeRules: "",
  testPayment: "true",
  zarinpalCodeHesabJari: "",
  walletCodeHesabJari: "",
  shopName: "فروشگاه",
  shopLogo: "",
  shopFavicon: "",
  shopDescription: "",
  siteName: "فروشگاه",
  siteDescription: "فروشگاه اینترنتی",
  currency: "ریال",
  timezone: "Asia/Tehran",
  contactPhone: "",
  contactEmail: "",
  contactAddress: "",
  socialInstagram: "",
  socialTelegram: "",
  socialWhatsapp: "",
  socialBale: "",
socialRubika: "",
  maintenanceMode: "false",
  maintenanceMessage: "",
  minOrderAmount: "0",
  maxOrderAmount: "0",
  stockWarningThreshold: "10",
  cartHoldMinutes: "60",
  allowBackorder: "false",
  showOutOfStock: "true",
  defaultUnit: "عدد",
  zarinpalMerchant: "",
  zibalMerchant: "",
  cashOnDelivery: "true",
  walletPayment: "true",
  minCartForZarinpal: "0",
  minCartForCOD: "0",
  minCartForWallet: "0",
  defaultShipping: "post_pishtaz",
  freeShippingThreshold: "0",
  shippingMethods: "",
  shippingPostDelay: "3-5 روز",
  shippingExpressDelay: "1-2 روز",
  shippingPeykDelay: "2-4 ساعت",
  taxPercent: "0",
  companyName: "",
  companyEconomicCode: "",
  companyRegistrationNumber: "",
  invoiceHeader: "",
  invoiceFooter: "",

  smsProvider: "melipayamak",
  smsApiKey: "",
  melipayamakUsername: "",
  melipayamakPassword: "",
  melipayamakFrom: "",
  melipayamakOtpBodyId: "",
  orderSmsTemplate: "",
  loginSmsTemplate: "",

  smtpHost: "",
  smtpPort: "587",
  smtpUser: "",
  smtpPass: "",
  notifyOrderConfirm: "true",
  notifyOrderShipped: "true",
  notifyOrderDelivered: "true",
  notifyLoginOtp: "true",
  notifyWalletChange: "true",
  nationalIdRequired: "false",
  otpLoginEnabled: "false",
  autoApproveComments: "false",
  passwordMinLength: "6",
  passwordRequireSpecial: "false",
  maxUploadSize: "2",
  maxUploadCount: "4",
  colorPrimary: "#ef4056",
  colorSecondary: "#19bfd3",
  colorText: "#3f3f3f",
  colorBg: "#f5f5f5",
  colorMuted: "#81858b",
  colorSuccess: "#28C76F",
  colorError: "#FF4C51",
  colorWarning: "#FF9F43",
  robotsTxt: "User-agent: *\nAllow: /\n",
  cacheEnabled: "true",
};

export default function SettingsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormData>(defaults);
  const [footerConfig, setFooterConfig] = useState<Record<string, unknown>>({});
  const [enamadImage, setEnamadImage] = useState("");
  const [enamadLink, setEnamadLink] = useState("");
  const [baleBotToken, setBaleBotToken] = useState("");
  const [baleAdminChatId, setBaleAdminChatId] = useState("");
  const [hasBaleBotToken, setHasBaleBotToken] = useState(false);
  const [baleSettingsLoading, setBaleSettingsLoading] = useState(false);
  const [baleSettingsSaving, setBaleSettingsSaving] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<"logo" | "favicon">("logo");
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [shippingMethodsList, setShippingMethodsList] = useState<any[]>([]);
  const [shippingProductCode, setShippingProductCode] = useState("");
  const [baleOrderNotifications, setBaleOrderNotifications] = useState(false);
  const [clearZarinpalMerchant, setClearZarinpalMerchant] = useState(false);
  const [clearZibalMerchant, setClearZibalMerchant] = useState(false);
  const [provinceShippingRates, setProvinceShippingRates] = useState<
    {
      province: string;
      price: number;
      isActive: boolean;
      configured?: boolean;
    }[]
  >([]);
  const [shippingWeightCost, setShippingWeightCost] = useState("0");
  const updateField = useCallback((field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);
  const clearMerchant = (field: "zarinpalMerchant" | "zibalMerchant") => {
  updateField(field, "");

  if (field === "zarinpalMerchant") {
    setClearZarinpalMerchant(true);
  } else {
    setClearZibalMerchant(true);
  }
};
  const fetchBaleSettings = async () => {
    setBaleSettingsLoading(true);

    try {
      const result = await api.get<{
        baleOrderNotifications: boolean;
        hasBaleBotToken: boolean;
        baleAdminChatId: string;
      }>("/admin/bale-settings");
      setBaleOrderNotifications(result.baleOrderNotifications ?? false);
      setHasBaleBotToken(result.hasBaleBotToken);
      setBaleAdminChatId(result.baleAdminChatId ?? "");
    } catch (error) {
      toast.addToast(
        error instanceof Error ? error.message : "خطا در دریافت تنظیمات بله",
        "error",
      );
    } finally {
      setBaleSettingsLoading(false);
    }
  };

  const saveBaleSettings = async () => {
    setBaleSettingsSaving(true);

    try {
      const payload: {
        baleOrderNotifications: boolean;
        baleBotToken?: string;
        baleAdminChatId: string;
      } = {
        baleOrderNotifications,
        baleAdminChatId: baleAdminChatId.trim(),
      };

      if (baleBotToken.trim()) {
        payload.baleBotToken = baleBotToken.trim();
      }

      const result = await api.put<{
        baleOrderNotifications: boolean;
        hasBaleBotToken: boolean;
        baleAdminChatId: string;
      }>("/admin/bale-settings", payload);

      setHasBaleBotToken(result.hasBaleBotToken);
      setBaleAdminChatId(result.baleAdminChatId ?? "");
      setBaleBotToken("");

      toast.addToast("تنظیمات بله ذخیره شد", "success");
    } catch (error) {
      toast.addToast(
        error instanceof Error ? error.message : "خطا در ذخیره تنظیمات بله",
        "error",
      );
    } finally {
      setBaleSettingsSaving(false);
    }
  };

  const saveShippingProductCode = async () => {
    try {
      await api.put("/site-config/shipping-product-code", {
        value: shippingProductCode.trim(),
      });

      alert("کد کالای هزینه ارسال با موفقیت ذخیره شد");
    } catch (error) {
      console.error("خطا در ذخیره کد کالای هزینه ارسال:", error);

      alert("ذخیره کد کالا انجام نشد");
    }
  };
  // Fetch settings
  const fetchSettings = useCallback(async () => {
    try {
      const [shippingMethods, provinceRates, weightCostConfig] =
        await Promise.all([
          api.get<any[]>("/shipping/methods/all"),
          api.get<
            {
              province: string;
              price: number;
              isActive: boolean;
              configured?: boolean;
            }[]
          >("/shipping/province-rates/all"),
          api.get<any>("/site-config/shipping-weight-cost"),
        ]);

      setShippingMethodsList(shippingMethods);
      setProvinceShippingRates(provinceRates);
      setShippingWeightCost(String(weightCostConfig?.value ?? 0));

      const [siteConfig, shopSettings] = await Promise.all([
        api.get<Record<string, string>>("/settings"),
        api.get<any>("/admin/settings"),
      ]);

      let savedFooterConfig: Record<string, unknown> = {};

try {
  const parsedFooterConfig = siteConfig.footer_config
    ? JSON.parse(siteConfig.footer_config)
    : {};

  if (
    parsedFooterConfig &&
    typeof parsedFooterConfig === "object" &&
    !Array.isArray(parsedFooterConfig)
  ) {
    savedFooterConfig = parsedFooterConfig;
  }
} catch {
  savedFooterConfig = {};
}

setFooterConfig(savedFooterConfig);
setEnamadImage(
  typeof savedFooterConfig.enamadImage === "string"
    ? savedFooterConfig.enamadImage
    : ""
);
setEnamadLink(
  typeof savedFooterConfig.enamadLink === "string"
    ? savedFooterConfig.enamadLink
    : ""
);

      setSavedSecrets({
        smsApiKey: Boolean(shopSettings.hasSmsApiKey),
        melipayamakUsername: Boolean(shopSettings.hasMelipayamakUsername),
        melipayamakPassword: Boolean(shopSettings.hasMelipayamakPassword),
      });

      setEditSmsCredentials(
  !shopSettings.hasMelipayamakUsername &&
  !shopSettings.hasMelipayamakPassword
);

      let colors: Record<string, string> = {};
      try {
        colors = JSON.parse(siteConfig.global_colors || "{}");
      } catch {}

      setForm({
        // General
        testPayment: siteConfig.test_payment || "true",
        zarinpalCodeHesabJari: siteConfig.zarinpal_code_hesab_jari || "",
        walletCodeHesabJari: siteConfig.wallet_code_hesab_jari || "",
        shopName: shopSettings.shopName || defaults.shopName,
        shopLogo: shopSettings.shopLogo || "",
        shopFavicon: shopSettings.shopFavicon || "",
        shopDescription: shopSettings.shopDescription || "",
        siteName: siteConfig.site_name || defaults.siteName,
        siteDescription:
        siteConfig.site_description || defaults.siteDescription,
        storeRules: siteConfig.store_rules || "",
        currency: siteConfig.currency || defaults.currency,
        timezone: siteConfig.timezone || defaults.timezone,
        contactPhone: shopSettings.contactPhone || "",
        contactEmail: shopSettings.contactEmail || "",
        contactAddress: shopSettings.contactAddress || "",
        socialInstagram: shopSettings.socialInstagram || "",
        socialTelegram: shopSettings.socialTelegram || "",
        socialWhatsapp: shopSettings.socialWhatsapp || "",
        socialBale: shopSettings.socialBale || "",
        socialRubika: shopSettings.socialRubika || "",
        maintenanceMode: siteConfig.maintenance_mode || "false",
        maintenanceMessage: siteConfig.maintenance_message || "",
        // Sales
        minOrderAmount: String(shopSettings.minOrderAmount ?? 0),
        maxOrderAmount: siteConfig.max_order_amount || "0",
        stockWarningThreshold: siteConfig.stock_warning_threshold || "10",
        cartHoldMinutes: siteConfig.cart_hold_minutes || "60",
        allowBackorder: siteConfig.allow_backorder || "false",
        showOutOfStock: siteConfig.show_out_of_stock || "true",
        defaultUnit: siteConfig.default_unit || defaults.defaultUnit,
        // Payment
        zarinpalMerchant: shopSettings.zarinpalMerchant || "",
        zibalMerchant: shopSettings.zibalMerchant || "",
        cashOnDelivery: siteConfig.cash_on_delivery || "true",
        walletPayment: siteConfig.wallet_payment || "true",
        minCartForZarinpal: siteConfig.min_cart_for_zarinpal || "0",
        minCartForCOD: siteConfig.min_cart_for_cod || "0",
        minCartForWallet: siteConfig.min_cart_for_wallet || "0",
        // Shipping
        defaultShipping: siteConfig.default_shipping || "post_pishtaz",
        freeShippingThreshold: siteConfig.free_shipping_threshold || "0",
        shippingMethods: siteConfig.shipping_methods || "",
        shippingPostDelay:
          siteConfig.shipping_post_delay || defaults.shippingPostDelay,
        shippingExpressDelay:
          siteConfig.shipping_express_delay || defaults.shippingExpressDelay,
        shippingPeykDelay:
          siteConfig.shipping_peyk_delay || defaults.shippingPeykDelay,
        // Tax
        taxPercent: String(shopSettings.taxPercent ?? 0),
        companyName: siteConfig.company_name || "",
        companyEconomicCode: siteConfig.company_economic_code || "",
        companyRegistrationNumber: siteConfig.company_registration_number || "",
        invoiceHeader: siteConfig.invoice_header || "",
        invoiceFooter: siteConfig.invoice_footer || "",
        // SMS & Email

        // SMS & Email
        smsProvider: shopSettings.smsProvider || "melipayamak",
        smsApiKey: "",
        melipayamakUsername: "",
        melipayamakPassword: "",
        melipayamakFrom: shopSettings.melipayamakFrom || "",
        melipayamakOtpBodyId: shopSettings.melipayamakOtpBodyId || "",
        orderSmsTemplate: shopSettings.orderSmsTemplate || "",
        loginSmsTemplate: siteConfig.login_sms_template || "",

        smtpHost: siteConfig.smtp_host || "",
        smtpPort: siteConfig.smtp_port || "587",
        smtpUser: siteConfig.smtp_user || "",
        smtpPass: siteConfig.smtp_pass || "",
        notifyOrderConfirm: siteConfig.notify_order_confirm || "true",
        notifyOrderShipped: siteConfig.notify_order_shipped || "true",
        notifyOrderDelivered: siteConfig.notify_order_delivered || "true",
        notifyLoginOtp: siteConfig.notify_login_otp || "true",
        notifyWalletChange: siteConfig.notify_wallet_change || "true",
        // Account
        nationalIdRequired: siteConfig.national_id_required || "false",
        otpLoginEnabled: siteConfig.otp_login_enabled || "false",
        autoApproveComments: siteConfig.auto_approve_comments || "false",
        passwordMinLength: siteConfig.password_min_length || "6",
        passwordRequireSpecial: siteConfig.password_require_special || "false",
        maxUploadSize: siteConfig.max_upload_size || "2",
        maxUploadCount: siteConfig.max_upload_count || "4",
        // Colors
        colorPrimary: colors.primary || defaults.colorPrimary,
        colorSecondary: colors.secondary || defaults.colorSecondary,
        colorText: colors.text || defaults.colorText,
        colorBg: colors.bg || defaults.colorBg,
        colorMuted: colors.muted || defaults.colorMuted,
        colorSuccess: colors.success || defaults.colorSuccess,
        colorError: colors.error || defaults.colorError,
        colorWarning: colors.warning || defaults.colorWarning,
        // Advanced
        robotsTxt: siteConfig.robots_txt || defaults.robotsTxt,
        cacheEnabled: siteConfig.cache_enabled || "true",
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (activeTab === "bale") {
      fetchBaleSettings();
    }
  }, [activeTab]);

  const [savedSecrets, setSavedSecrets] = useState({
    smsApiKey: false,
    melipayamakUsername: false,
    melipayamakPassword: false,
  });

  const [editSmsCredentials, setEditSmsCredentials] = useState(false);

  // Open media modal
  const openMedia = (target: "logo" | "favicon") => {
    setMediaTarget(target);
    setMediaModalOpen(true);

    api
      .get<any>("/upload?type=image")
      .then((res) => {
        console.log("MEDIA RESPONSE:", res);
        setMediaList(res.data || []);
      })
      .catch((err) => {
        console.error("MEDIA LOAD ERROR:", err);
        setMediaList([]);
      });
  };

  const selectMedia = (url: string) => {
    updateField(mediaTarget === "logo" ? "shopLogo" : "shopFavicon", url);
    setMediaModalOpen(false);
  };

  // Save
  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedFooterConfig = {
  ...footerConfig,
  enamadImage: enamadImage.trim(),
  enamadLink: enamadLink.trim(),
};
      const siteConfigData: Record<string, string> = {
        test_payment: form.testPayment,
        zarinpal_code_hesab_jari: form.zarinpalCodeHesabJari,
        footer_config: JSON.stringify(updatedFooterConfig),
        wallet_code_hesab_jari: form.walletCodeHesabJari,
        site_name: form.siteName,
        site_description: form.siteDescription,
        store_rules: form.storeRules,
        currency: form.currency,
        timezone: form.timezone,
        maintenance_mode: form.maintenanceMode,
        maintenance_message: form.maintenanceMessage,
        max_order_amount: form.maxOrderAmount,
        stock_warning_threshold: form.stockWarningThreshold,
        cart_hold_minutes: form.cartHoldMinutes,
        allow_backorder: form.allowBackorder,
        show_out_of_stock: form.showOutOfStock,
        default_unit: form.defaultUnit,
        cash_on_delivery: form.cashOnDelivery,
        wallet_payment: form.walletPayment,
        min_cart_for_zarinpal: form.minCartForZarinpal,
        min_cart_for_cod: form.minCartForCOD,
        min_cart_for_wallet: form.minCartForWallet,
        default_shipping: form.defaultShipping,
        free_shipping_threshold: form.freeShippingThreshold,
        shipping_methods: form.shippingMethods,
        shipping_post_delay: form.shippingPostDelay,
        shipping_express_delay: form.shippingExpressDelay,
        shipping_peyk_delay: form.shippingPeykDelay,
        company_name: form.companyName,
        company_economic_code: form.companyEconomicCode,
        company_registration_number: form.companyRegistrationNumber,
        invoice_header: form.invoiceHeader,
        invoice_footer: form.invoiceFooter,
        login_sms_template: form.loginSmsTemplate,
        smtp_host: form.smtpHost,
        smtp_port: form.smtpPort,
        smtp_user: form.smtpUser,
        smtp_pass: form.smtpPass,
        notify_order_confirm: form.notifyOrderConfirm,
        notify_order_shipped: form.notifyOrderShipped,
        notify_order_delivered: form.notifyOrderDelivered,
        notify_login_otp: form.notifyLoginOtp,
        notify_wallet_change: form.notifyWalletChange,
        national_id_required: form.nationalIdRequired,
        otp_login_enabled: form.otpLoginEnabled,
        auto_approve_comments: form.autoApproveComments,
        password_min_length: form.passwordMinLength,
        password_require_special: form.passwordRequireSpecial,
        max_upload_size: form.maxUploadSize,
        max_upload_count: form.maxUploadCount,
        robots_txt: form.robotsTxt,
        cache_enabled: form.cacheEnabled,
        global_colors: JSON.stringify({
          primary: form.colorPrimary,
          secondary: form.colorSecondary,
          text: form.colorText,
          bg: form.colorBg,
          muted: form.colorMuted,
          success: form.colorSuccess,
          error: form.colorError,
          warning: form.colorWarning,
        }),
      };
      console.log("SAVING SHOP LOGO:", form.shopLogo);
      await Promise.all([
        api.put("/settings", siteConfigData),
        api.put("/admin/settings", {
          zarinpalMerchant: clearZarinpalMerchant
  ? null
  : form.zarinpalMerchant.trim() || undefined,

zibalMerchant: clearZibalMerchant
  ? null
  : form.zibalMerchant.trim() || undefined,

clearZarinpalMerchant,
clearZibalMerchant,
          shopName: form.shopName,
          shopLogo: form.shopLogo,
          shopFavicon: form.shopFavicon,
          shopDescription: form.shopDescription,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
          contactAddress: form.contactAddress,
          socialInstagram: form.socialInstagram,
          socialTelegram: form.socialTelegram,
          socialWhatsapp: form.socialWhatsapp,
          socialBale: form.socialBale,
          socialRubika: form.socialRubika,
          minOrderAmount: Number(form.minOrderAmount),
          taxPercent: Number(form.taxPercent),
          smsProvider: form.smsProvider,
          smsApiKey: form.smsApiKey,
          ...(editSmsCredentials ? {
  melipayamakUsername: form.melipayamakUsername,
  melipayamakPassword: form.melipayamakPassword,
} : {}),
          melipayamakFrom: form.melipayamakFrom,
          melipayamakOtpBodyId: form.melipayamakOtpBodyId,
          orderSmsTemplate: form.orderSmsTemplate,
        }),
        api.put("/site-config/shipping-weight-cost", {
          value: Number(shippingWeightCost),
        }),
        // ذخیره تعرفه ارسال استان‌ها
        ...provinceShippingRates.map((rate) =>
          api.put(
            `/shipping/province-rates/${encodeURIComponent(rate.province)}`,
            {
              price: Number(rate.price),
              isActive: Boolean(rate.isActive),
            },
          ),
        ),
        // ذخیره روش‌های ارسال
        ...shippingMethodsList.map((method) =>
          api.put(`/shipping/methods/${method.id}`, {
            name: method.name,
            isDefault: Boolean(method.isDefault),
            description: method.description || undefined,
            basePrice: Number(method.basePrice ?? 0),
            freeThreshold: Number(method.freeThreshold ?? 0),
            estimatedDays: method.estimatedDays || "",
            weightCost: Number(method.weightCost ?? 0),
            sortOrder: Number(method.sortOrder ?? 0),
            isActive: Boolean(method.isActive),
          }),
        ),
      ]);
      setClearZarinpalMerchant(false);
setClearZibalMerchant(false);
if (editSmsCredentials) {
  const usernameSaved =
    Boolean(form.melipayamakUsername) || savedSecrets.melipayamakUsername;
  const passwordSaved =
    Boolean(form.melipayamakPassword) || savedSecrets.melipayamakPassword;

  setSavedSecrets((prev) => ({
    ...prev,
    melipayamakUsername: usernameSaved,
    melipayamakPassword: passwordSaved,
  }));

  setForm((prev) => ({
    ...prev,
    melipayamakUsername: "",
    melipayamakPassword: "",
  }));

  setEditSmsCredentials(!usernameSaved && !passwordSaved);
}
      toast.addToast("تنظیمات با موفقیت ذخیره شد", "success");
    } catch (err: any) {
      toast.addToast(err.message || "خطا در ذخیره تنظیمات", "error");
    } finally {
      setSaving(false);
    }
  };

 const renderField = (
  label: string,
  field: keyof FormData,
  type: string = "text",
  options?: { value: string; label: string }[],
) => {
  const value = form[field];

  const secretStatus =
    field === "smsApiKey"
      ? savedSecrets.smsApiKey
      : field === "melipayamakUsername"
        ? savedSecrets.melipayamakUsername
        : field === "melipayamakPassword"
          ? savedSecrets.melipayamakPassword
          : false;

  const isMerchantField =
    field === "zarinpalMerchant" ||
    field === "zibalMerchant";

  return (
    <div className="mb-4">
      <label
        className="block text-sm font-medium mb-1.5"
        style={{ color: "var(--v-text)" }}
      >
        {label}
      </label>

      {secretStatus && (
        <p className="text-xs mb-2" style={{ color: "var(--v-success)" }}>
          مقدار قبلی ذخیره شده است؛ برای حفظ آن، این فیلد را خالی بگذار.
        </p>
      )}

      {type === "select" && options ? (
        <select
          className="v-select"
          value={value}
          onChange={(e) => updateField(field, e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          className="v-input min-h-[100px]"
          value={value}
          onChange={(e) => updateField(field, e.target.value)}
        />
      ) : (
        <div className="flex gap-2">
          <input
            name={
              field === "melipayamakUsername"
                ? "sms_gateway_username"
                : field === "melipayamakPassword"
                  ? "sms_gateway_secret"
                  : field
            }
            autoComplete={
              field === "melipayamakUsername"
                ? "off"
                : field === "melipayamakPassword"
                  ? "new-password"
                  : undefined
            }
            type={type}
            className="v-input flex-1 min-w-0"
            value={value}
            placeholder={secretStatus ? "برای حفظ مقدار فعلی، خالی بگذار" : ""}
            onChange={(e) => updateField(field, e.target.value)}
          />

          {isMerchantField && (
  <button
    type="button"
    onClick={() =>
      clearMerchant(field as "zarinpalMerchant" | "zibalMerchant")
    }
    className="px-3 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-sm"
  >
    حذف مرچنت
  </button>
)}
        </div>
      )}
    </div>
  );
};

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-[var(--v-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--v-text)" }}>
            تنظیمات
          </h1>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--v-text-secondary)" }}
          >
            مدیریت تنظیمات فروشگاه
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="v-btn v-btn-primary"
        >
          <Icon
            icon={saving ? "tabler:loader-2" : "tabler:device-floppy"}
            className={`w-4 h-4 ${saving ? "animate-spin" : ""}`}
          />
          {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
        </button>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1 mb-6 overflow-x-auto pb-1 scrollbar-hide"
        style={{ borderBottom: "1px solid var(--v-divider)" }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap rounded-t-lg transition-all"
            style={{
              color:
                activeTab === tab.id
                  ? "var(--v-primary)"
                  : "var(--v-text-secondary)",
              borderBottom:
                activeTab === tab.id
                  ? "2px solid var(--v-primary)"
                  : "2px solid transparent",
              fontWeight: activeTab === tab.id ? 600 : 400,
            }}
          >
            <Icon icon={tab.icon} className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="v-card p-6">
        {/* General */}
        {activeTab === "general" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              اطلاعات فروشگاه
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("نام فروشگاه", "shopName")}
              {renderField("نام سایت", "siteName")}
              {renderField("توضیحات فروشگاه", "shopDescription")}
              {renderField("توضیحات سایت", "siteDescription")}
              {renderField("قوانین و مقررات فروشگاه", "storeRules", "textarea")}
              {renderField("واحد پول", "currency", "select", [
                { value: "ریال", label: "ریال" },
                { value: "ریال", label: "ریال" },
              ])}
              {renderField("منطقه زمانی", "timezone", "select", [
                { value: "Asia/Tehran", label: "تهران (UTC+3:30)" },
                { value: "Asia/Kabul", label: "کابل (UTC+4:30)" },
              ])}
              {renderField("تلفن تماس", "contactPhone")}
              {renderField("ایمیل", "contactEmail")}
              {renderField("آدرس", "contactAddress")}
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  لوگوی فروشگاه
                </label>
                <div className="flex items-center gap-3">
                  {form.shopLogo && (
                    <img
                      src={mediaUrl(form.shopLogo)}
                      alt="logo"
                      className="w-16 h-16 rounded-lg object-cover"
                      style={{ border: "1px solid var(--v-border)" }}
                    />
                  )}
                  <button
                    onClick={() => openMedia("logo")}
                    className="v-btn v-btn-secondary v-btn-sm"
                  >
                    <Icon icon="tabler:photo" className="w-3.5 h-3.5" />
                    انتخاب تصویر
                  </button>
                  {form.shopLogo && (
                    <button
                      onClick={() => updateField("shopLogo", "")}
                      className="v-btn v-btn-sm"
                      style={{ color: "var(--v-error)" }}
                    >
                      <Icon icon="tabler:x" className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  فاوآیکون
                </label>
                <div className="flex items-center gap-3">
                  {form.shopFavicon && (
                    <img
                      src={mediaUrl(form.shopFavicon)}
                      alt="favicon"
                      className="w-10 h-10 rounded object-cover"
                      style={{ border: "1px solid var(--v-border)" }}
                    />
                  )}
                  <button
                    onClick={() => openMedia("favicon")}
                    className="v-btn v-btn-secondary v-btn-sm"
                  >
                    <Icon icon="tabler:photo" className="w-3.5 h-3.5" />
                    انتخاب تصویر
                  </button>
                  {form.shopFavicon && (
                    <button
                      onClick={() => updateField("shopFavicon", "")}
                      className="v-btn v-btn-sm"
                      style={{ color: "var(--v-error)" }}
                    >
                      <Icon icon="tabler:x" className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              شبکه‌های اجتماعی
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("اینستاگرام", "socialInstagram")}
              {renderField("تلگرام", "socialTelegram")}
              {renderField("واتساپ", "socialWhatsapp")}
              {renderField("بله", "socialBale")}
              {renderField("روبیکا", "socialRubika")}
            </div>

            <h2
  className="text-lg font-bold mt-8 mb-4"
  style={{ color: "var(--v-text)" }}
>
  نماد اعتماد الکترونیکی (اینماد)
</h2>

<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <div>
    <label
      className="block text-sm font-medium mb-1.5"
      style={{ color: "var(--v-text)" }}
    >
      آدرس تصویر اینماد
    </label>
    <input
      type="url"
      className="v-input"
      value={enamadImage}
      placeholder="https://..."
      onChange={(e) => setEnamadImage(e.target.value)}
    />
  </div>

  <div>
    <label
      className="block text-sm font-medium mb-1.5"
      style={{ color: "var(--v-text)" }}
    >
      لینک استعلام اینماد
    </label>
    <input
      type="url"
      className="v-input"
      value={enamadLink}
      placeholder="https://trustseal.enamad.ir/..."
      onChange={(e) => setEnamadLink(e.target.value)}
    />
  </div>
</div>

{enamadImage && (
  <div className="mt-4">
    <p
      className="text-sm mb-2"
      style={{ color: "var(--v-text-secondary)" }}
    >
      پیش‌نمایش اینماد
    </p>
    <img
      src={enamadImage}
      alt="پیش‌نمایش اینماد"
      className="h-20 w-20 object-contain rounded border p-2"
    />
  </div>
)}

            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              حالت تعمیرات
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("فعالسازی", "maintenanceMode", "select", [
                { value: "false", label: "غیرفعال" },
                { value: "true", label: "فعال" },
              ])}
              {renderField("پیام حالت تعمیرات", "maintenanceMessage")}
            </div>
          </div>
        )}

        {/* Sales */}
        {activeTab === "sales" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات فروش
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("حداقل مبلغ سفارش", "minOrderAmount", "number")}
              {renderField(
                "حداکثر مبلغ سفارش (0 = بدون محدودیت)",
                "maxOrderAmount",
                "number",
              )}
              {renderField(
                "آستانه هشدار کمبود موجودی",
                "stockWarningThreshold",
                "number",
              )}
              {renderField(
                "مدت نگهداری سبد خرید (دقیقه)",
                "cartHoldMinutes",
                "number",
              )}
              {renderField("مجاز به پیش‌خرید", "allowBackorder", "select", [
                { value: "false", label: "غیرفعال" },
                { value: "true", label: "فعال" },
              ])}
              {renderField(
                "نمایش محصولات ناموجود",
                "showOutOfStock",
                "select",
                [
                  { value: "true", label: "نمایش داده شود" },
                  { value: "false", label: "مخفی شود" },
                ],
              )}
              {renderField("واحد شمارش پیش‌فرض", "defaultUnit", "select", [
                { value: "عدد", label: "عدد" },
                { value: "کیلوگرم", label: "کیلوگرم" },
                { value: "متر", label: "متر" },
                { value: "لیتر", label: "لیتر" },
                { value: "بسته", label: "بسته" },
                { value: "جفت", label: "جفت" },
              ])}
            </div>
          </div>
        )}

        {activeTab === "payment" && (
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold mb-6">تنظیمات پرداخت</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("پرداخت تستی", "testPayment", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}

              {renderField("کد مرچنت زرین‌پال", "zarinpalMerchant")}

              {renderField("کد مرچنت زیبال", "zibalMerchant")}

              {renderField("کد حساب جاری زرین‌پال", "zarinpalCodeHesabJari")}

              {renderField("پرداخت در محل", "cashOnDelivery", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}

              {renderField("پرداخت با کیف پول", "walletPayment", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}

              {renderField("کد حساب جاری کیف پول", "walletCodeHesabJari")}
            </div>

            <h2 className="text-xl font-bold mt-8 mb-6">
              حداقل مبلغ برای هر روش
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField(
                "حداقل برای زرین‌پال",
                "minCartForZarinpal",
                "number",
              )}

              {renderField(
                "حداقل برای پرداخت در محل",
                "minCartForCOD",
                "number",
              )}

              {renderField("حداقل برای کیف پول", "minCartForWallet", "number")}
            </div>

            <div className="mt-6 rounded-lg border bg-blue-50 p-4 text-sm text-blue-800">
              <div className="font-bold mb-2">حالت تست</div>

              <p>
                وقتی پرداخت تستی فعال باشد، نیازی به مرچنت زرین‌پال نیست. سفارش
                مستقیماً به عنوان پرداخت موفق ثبت می‌شود.
              </p>

              <p className="mt-2">
                پرداخت در محل هیچ حساب جاری دریافت نمی‌کند و به صورت پرداخت‌نشده
                وارد حسابداری می‌شود.
              </p>
            </div>
          </div>
        )}

        {/* Shipping */}
        {activeTab === "shipping" && (
          <div className="w-full max-w-5xl space-y-4" dir="rtl">
            {/* تنظیمات عمومی ارسال */}

            {/* کد کالای هزینه ارسال */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Icon icon="tabler:barcode" width="20" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-800">
                    کد کالای هزینه ارسال در حسابداری
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    کد کالای تعریف‌شده برای هزینه ارسال در نرم‌افزار حسابداری
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="w-full max-w-sm">
                  <label className="mb-1.5 block text-xs font-medium text-gray-600">
                    کد کالا
                  </label>
                  <input
                    type="text"
                    value={shippingProductCode}
                    onChange={(e) => setShippingProductCode(e.target.value)}
                    placeholder="مثلاً 900001"
                    className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                    dir="ltr"
                  />
                </div>

                <button
                  type="button"
                  onClick={saveShippingProductCode}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                  <Icon icon="tabler:device-floppy" width="17" />
                  ذخیره کد کالا
                </button>
              </div>
            </div>

            {/* روش‌های ارسال */}
            {/* <div>
      <h2 className="text-lg font-semibold mb-4">
        روش‌های ارسال
      </h2>

      <div className="space-y-4">
        {shippingMethodsList.map((method) => (
          <div
            key={method.id}
            className="border rounded-xl p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">
                  {method.name}
                </h3>

                <p className="text-sm text-gray-500">
                  {method.description || "بدون توضیحات"}
                </p>
              </div>

              <span
                className={`text-sm ${
                  method.isActive
                    ? "text-green-600"
                    : "text-gray-400"
                }`}
              >
                {method.isActive ? "فعال" : "غیرفعال"}
              </span>
            </div>

            <div className="flex items-center gap-2">
  <input
    type="radio"
    name="defaultShipping"
    checked={method.isDefault === true}
    onChange={() => {
      setShippingMethodsList((prev) =>
        prev.map((item) => ({
          ...item,
          isDefault: item.id === method.id,
        })),
      );
    }}
  />

  <span>روش پیش‌فرض</span>
</div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-1">
                  هزینه پایه
                </label>

                <input
                  type="number"
                  value={method.basePrice ?? 0}
                  onChange={(e) => {
                    const value = Number(e.target.value);

                    setShippingMethodsList((prev) =>
                      prev.map((item) =>
                        item.id === method.id
                          ? { ...item, basePrice: value }
                          : item,
                      ),
                    );
                  }}
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">
                  حداقل مبلغ ارسال رایگان
                </label>

                <input
                  type="number"
                  value={method.freeThreshold ?? 0}
                  onChange={(e) => {
                    const value = Number(e.target.value);

                    setShippingMethodsList((prev) =>
                      prev.map((item) =>
                        item.id === method.id
                          ? { ...item, freeThreshold: value }
                          : item,
                      ),
                    );
                  }}
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">
                  زمان تقریبی ارسال
                </label>

                <input
                  type="text"
                  value={method.estimatedDays ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;

                    setShippingMethodsList((prev) =>
                      prev.map((item) =>
                        item.id === method.id
                          ? { ...item, estimatedDays: value }
                          : item,
                      ),
                    );
                  }}
                  placeholder="مثلاً 2-4 روز"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm mb-1">
                  هزینه هر کیلو
                </label>

                <input
                  type="number"
                  value={method.weightCost ?? 0}
                  onChange={(e) => {
                    const value = Number(e.target.value);

                    setShippingMethodsList((prev) =>
                      prev.map((item) =>
                        item.id === method.id
                          ? { ...item, weightCost: value }
                          : item,
                      ),
                    );
                  }}
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(method.isActive)}
                  onChange={(e) => {
                    const value = e.target.checked;

                    setShippingMethodsList((prev) =>
                      prev.map((item) =>
                        item.id === method.id
                          ? { ...item, isActive: value }
                          : item,
                      ),
                    );
                  }}
                />

                <span className="text-sm">
                  روش ارسال فعال باشد
                </span>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div> */}

            {/* نرخ سراسری وزن مرسوله */}
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <Icon icon="tabler:weight" width="20" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-800">
                    هزینه سراسری وزن مرسوله
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    هزینه هر کیلوگرم برای تمام استان‌ها
                  </p>
                </div>
              </div>

              <div className="max-w-sm">
                <label className="mb-1.5 block text-xs font-medium text-gray-600">
                  هزینه هر کیلوگرم (ریال)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={shippingWeightCost}
                  onChange={(e) => setShippingWeightCost(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            {/* تعرفه ارسال بر اساس استان */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Icon icon="tabler:map-pin" width="20" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-800">
                    تعرفه ارسال بر اساس استان
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    هزینه ارسال برای تمام شهرهای هر استان یکسان است.
                  </p>
                </div>
              </div>

              <div className="border-b border-gray-100 bg-gray-50 px-4 py-2.5">
                <p className="text-xs leading-6 text-gray-500">
                  برای رایگان‌کردن ارسال، مبلغ را صفر و تعرفه را فعال کن.
                  استان‌های غیرفعال در سبد خرید قابل سفارش نیستند.
                </p>
              </div>

              <div className="divide-y divide-gray-100">
                {provinceShippingRates.map((rate) => (
                  <div
                    key={rate.province}
                    className="grid grid-cols-1 items-center gap-3 px-4 py-3 transition hover:bg-violet-50/30 sm:grid-cols-[minmax(0,1fr)_200px_110px] sm:gap-4"
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        icon="tabler:map-pin"
                        width="17"
                        className="shrink-0 text-gray-400"
                      />
                      <span className="text-sm font-semibold text-gray-700">
                        {rate.province}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="shrink-0 text-xs text-gray-500 sm:hidden">
                        هزینه (ریال)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={rate.price}
                        onChange={(e) => {
                          const value = e.target.value;

                          setProvinceShippingRates((prev) =>
                            prev.map((item) =>
                              item.province === rate.province
                                ? {
                                    ...item,
                                    price: value === "" ? 0 : Number(value),
                                  }
                                : item,
                            ),
                          );
                        }}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={rate.isActive}
                        onChange={(e) => {
                          const checked = e.target.checked;

                          setProvinceShippingRates((prev) =>
                            prev.map((item) =>
                              item.province === rate.province
                                ? { ...item, isActive: checked }
                                : item,
                            ),
                          );
                        }}
                        className="h-4 w-4 cursor-pointer accent-violet-600"
                      />
                      <span
                        className={`text-xs font-semibold ${
                          rate.isActive ? "text-emerald-600" : "text-gray-400"
                        }`}
                      >
                        {rate.isActive ? "فعال" : "غیرفعال"}
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tax */}
        {activeTab === "tax" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات مالیاتی
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField(
                "درصد مالیات بر ارزش افزوده",
                "taxPercent",
                "number",
              )}
            </div>
            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              اطلاعات فاکتور رسمی
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("نام شرکت", "companyName")}
              {renderField("کد اقتصادی", "companyEconomicCode")}
              {renderField("شماره ثبت", "companyRegistrationNumber")}
            </div>
            <h2
              className="text-lg font-bold mt-6 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              قالب فاکتور
            </h2>
            <div className="grid grid-cols-1 gap-4">
              {renderField("سربرگ فاکتور", "invoiceHeader", "textarea")}
              {renderField("پاورقی فاکتور", "invoiceFooter", "textarea")}
            </div>
          </div>
        )}

        {/* SMS & Email */}
        {activeTab === "notifications" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات پیامک
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("پنل پیامک", "smsProvider", "select", [
                { value: "melipayamak", label: "ملی پیامک" },
                { value: "kavenegar", label: "کاوه‌نگار" },
                { value: "ghasedak", label: "آتیه‌داران (قاصدک)" },
                { value: "farazsms", label: "فراز اس ام اس" },
              ])}

              {form.smsProvider === "melipayamak" ? (
                <>

{savedSecrets.melipayamakUsername || savedSecrets.melipayamakPassword ? (
  editSmsCredentials ? (
    <>
      {renderField("نام کاربری ملی‌پیامک", "melipayamakUsername")}
      {renderField("رمز عبور ملی‌پیامک", "melipayamakPassword", "password")}
    </>
  ) : (
    <div className="mb-4 space-y-3">
      {savedSecrets.melipayamakUsername && (
        <div>
          <label className="text-sm block mb-1">
            نام کاربری ملی‌پیامک
          </label>
          <div
            className="v-input"
            aria-label="نام کاربری ذخیره شده"
            aria-readonly="true"
          >
            ••••••••••
          </div>
        </div>
      )}

      {savedSecrets.melipayamakPassword && (
        <div>
          <label className="text-sm block mb-1">
            رمز عبور ملی‌پیامک
          </label>
          <div
            className="v-input"
            aria-label="رمز عبور ذخیره شده"
            aria-readonly="true"
          >
            ••••••••••••
          </div>
        </div>
      )}

      <p className="text-sm" style={{ color: "var(--v-success)" }}>
        اطلاعات ورود ملی‌پیامک ذخیره شده است.
      </p>

      <button
        type="button"
        className="v-button"
        onClick={() => setEditSmsCredentials(true)}
      >
        تغییر اطلاعات ورود
      </button>
    </div>
  )
) : (
  <>
    {renderField("نام کاربری ملی‌پیامک", "melipayamakUsername")}
    {renderField("رمز عبور ملی‌پیامک", "melipayamakPassword", "password")}
  </>
)}

                  {renderField("شماره فرستنده ملی‌پیامک", "melipayamakFrom")}
                  {renderField(
                    "شناسه الگوی OTP ملی‌پیامک",
                    "melipayamakOtpBodyId",
                  )}
                  {renderField("قالب پیامک سفارش", "orderSmsTemplate")}
                </>
              ) : (
                <>
                  {renderField("کلید API", "smsApiKey", "password")}
                  {renderField("قالب پیامک سفارش", "orderSmsTemplate")}
                  {renderField("قالب پیامک ورود (OTP)", "loginSmsTemplate")}
                </>
              )}
            </div>

            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات ایمیل (SMTP)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("هاست", "smtpHost")}
              {renderField("پورت", "smtpPort", "number")}
              {renderField("نام کاربری", "smtpUser")}
              {renderField("رمز عبور", "smtpPass", "password")}
            </div>

            <h2
              className="text-lg font-bold mt-6 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              اعلان‌ها
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("تأیید سفارش", "notifyOrderConfirm", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
              {renderField("ارسال سفارش", "notifyOrderShipped", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
              {renderField("تحویل سفارش", "notifyOrderDelivered", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
              {renderField("رمز یکبار مصرف (OTP)", "notifyLoginOtp", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
              {renderField("تغییر کیف پول", "notifyWalletChange", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
            </div>
          </div>
        )}

        {/* Account */}
        {activeTab === "account" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات حساب کاربری
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField(
                "الزامی بودن کد ملی",
                "nationalIdRequired",
                "select",
                [
                  { value: "false", label: "غیرفعال" },
                  { value: "true", label: "فعال" },
                ],
              )}
              {renderField("ورود با OTP", "otpLoginEnabled", "select", [
                { value: "false", label: "غیرفعال" },
                { value: "true", label: "فعال" },
              ])}
              {renderField(
                "تأیید خودکار نظرات",
                "autoApproveComments",
                "select",
                [
                  { value: "false", label: "غیرفعال (نیاز به تأیید ادمین)" },
                  { value: "true", label: "فعال (نمایش خودکار)" },
                ],
              )}
            </div>

            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات امنیت رمز عبور
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("حداقل طول رمز", "passwordMinLength", "number")}
              {renderField(
                "الزام به کاراکتر خاص",
                "passwordRequireSpecial",
                "select",
                [
                  { value: "false", label: "غیرفعال" },
                  { value: "true", label: "فعال" },
                ],
              )}
            </div>

            <h2
              className="text-lg font-bold mt-8 mb-4"
              style={{ color: "var(--v-text)" }}
            >
              محدودیت آپلود کاربران
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField(
                "حداکثر حجم فایل (مگابایت)",
                "maxUploadSize",
                "number",
              )}
              {renderField(
                "حداکثر تعداد فایل در هر نظر",
                "maxUploadCount",
                "number",
              )}
            </div>
          </div>
        )}

        {/* Colors */}
        {activeTab === "colors" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              پالت رنگ سراسری
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "var(--v-text-secondary)" }}
            >
              این رنگ‌ها در سراسر فروشگاه و صفحه‌ساز استفاده می‌شوند. تغییر
              آن‌ها در تمام ویجت‌هایی که از رنگ سراسری استفاده می‌کنند اعمال
              می‌گردد.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ اصلی
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorPrimary}
                    onChange={(e) =>
                      updateField("colorPrimary", e.target.value)
                    }
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorPrimary}
                    onChange={(e) =>
                      updateField("colorPrimary", e.target.value)
                    }
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ ثانویه
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorSecondary}
                    onChange={(e) =>
                      updateField("colorSecondary", e.target.value)
                    }
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorSecondary}
                    onChange={(e) =>
                      updateField("colorSecondary", e.target.value)
                    }
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ متن
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorText}
                    onChange={(e) => updateField("colorText", e.target.value)}
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorText}
                    onChange={(e) => updateField("colorText", e.target.value)}
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ پس‌زمینه
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorBg}
                    onChange={(e) => updateField("colorBg", e.target.value)}
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorBg}
                    onChange={(e) => updateField("colorBg", e.target.value)}
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ کم‌رنگ
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorMuted}
                    onChange={(e) => updateField("colorMuted", e.target.value)}
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorMuted}
                    onChange={(e) => updateField("colorMuted", e.target.value)}
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ موفقیت
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorSuccess}
                    onChange={(e) =>
                      updateField("colorSuccess", e.target.value)
                    }
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorSuccess}
                    onChange={(e) =>
                      updateField("colorSuccess", e.target.value)
                    }
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ خطا
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorError}
                    onChange={(e) => updateField("colorError", e.target.value)}
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorError}
                    onChange={(e) => updateField("colorError", e.target.value)}
                  />
                </div>
              </div>
              <div className="mb-4">
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: "var(--v-text)" }}
                >
                  رنگ هشدار
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                    value={form.colorWarning}
                    onChange={(e) =>
                      updateField("colorWarning", e.target.value)
                    }
                  />
                  <input
                    type="text"
                    className="v-input flex-1"
                    value={form.colorWarning}
                    onChange={(e) =>
                      updateField("colorWarning", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Advanced */}
        {activeTab === "advanced" && (
          <div className="max-w-2xl">
            <h2
              className="text-lg font-bold mb-4"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات پیشرفته
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderField("فعال بودن کش", "cacheEnabled", "select", [
                { value: "true", label: "فعال" },
                { value: "false", label: "غیرفعال" },
              ])}
            </div>
            <div className="mt-4">
              {renderField("robots.txt", "robotsTxt", "textarea")}
            </div>
            <div className="mt-8">
              <h3
                className="text-lg font-bold mb-4"
                style={{ color: "var(--v-text)" }}
              >
                ابزارها
              </h3>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    localStorage.clear();
                    toast.addToast("کش مرورگر پاک شد", "success");
                  }}
                  className="v-btn v-btn-secondary"
                >
                  <Icon icon="tabler:trash" className="w-4 h-4" />
                  پاک‌سازی کش
                </button>
                <button
                  onClick={() => {
                    toast.addToast(
                      "لطفاً از دیتابیس در پنل مدیریت دیتابیس بکاپ بگیرید",
                      "info",
                    );
                  }}
                  className="v-btn v-btn-secondary"
                >
                  <Icon icon="tabler:database-export" className="w-4 h-4" />
                  پشتیبان‌گیری
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bale Settings */}
        {activeTab === "bale" && (
          <div className="max-w-2xl space-y-6">
            <h2
              className="text-lg font-bold"
              style={{ color: "var(--v-text)" }}
            >
              تنظیمات ربات بله
            </h2>

            <div
              className="rounded-lg p-4 text-sm"
              style={{
                background: "var(--v-bg-secondary)",
                color: "var(--v-text-secondary)",
              }}
            >
              توکن ربات محرمانه است و پس از ذخیره دوباره نمایش داده نمی‌شود.
              برای حفظ توکن فعلی، فیلد توکن را خالی بگذار.
              {hasBaleBotToken
                ? " در حال حاضر یک توکن ذخیره شده است."
                : " هنوز توکنی ذخیره نشده است."}
            </div>

            <div className="space-y-2">
              <label
                className="block text-sm font-medium"
                style={{ color: "var(--v-text)" }}
              >
                توکن ربات بله
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={baleBotToken}
                onChange={(e) => setBaleBotToken(e.target.value)}
                placeholder={
                  hasBaleBotToken
                    ? "برای حفظ توکن فعلی خالی بگذار"
                    : "توکن ربات را وارد کن"
                }
                className="v-input w-full"
                dir="ltr"
              />
            </div>

            <div className="space-y-2">
              <label
                className="block text-sm font-medium"
                style={{ color: "var(--v-text)" }}
              >
                شناسه چت مدیر بله
              </label>
              <textarea
  value={baleAdminChatId}
  onChange={(e) => setBaleAdminChatId(e.target.value)}
  placeholder={"هر شناسه را در یک خط وارد کنید\n123456789\n987654321"}
  className="v-input w-full min-h-[120px] resize-y"
  dir="ltr"
/>
<p
  className="text-xs"
  style={{ color: "var(--v-text-secondary)" }}
>
  هر شناسه بله را در یک خط جداگانه وارد کنید.
</p>
            </div>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={baleOrderNotifications}
                onChange={(e) => setBaleOrderNotifications(e.target.checked)}
              />
              <span>اعلان سفارش جدید</span>
            </label>
            <p className="text-sm" style={{ color: "var(--v-text-secondary)" }}>
              با فعال‌کردن این گزینه، شماره سفارش، اقلام و مبلغ نهایی پس از ثبت
              سفارش به بله ارسال می‌شود.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={fetchBaleSettings}
                disabled={baleSettingsLoading || baleSettingsSaving}
                className="v-btn v-btn-secondary"
              >
                {baleSettingsLoading ? "در حال دریافت..." : "بارگذاری مجدد"}
              </button>

              <button
                type="button"
                onClick={saveBaleSettings}
                disabled={baleSettingsSaving || baleSettingsLoading}
                className="v-btn v-btn-primary"
              >
                {baleSettingsSaving ? "در حال ذخیره..." : "ذخیره تنظیمات بله"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Media Modal */}
      {mediaModalOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30"
            onClick={() => setMediaModalOpen(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="w-full max-w-2xl max-h-[80vh] rounded-xl p-6 overflow-y-auto"
              style={{
                background: "var(--v-card)",
                border: "1px solid var(--v-border)",
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3
                  className="text-lg font-bold"
                  style={{ color: "var(--v-text)" }}
                >
                  انتخاب تصویر
                </h3>
                <button
                  onClick={() => setMediaModalOpen(false)}
                  className="v-btn v-btn-sm"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  <Icon icon="tabler:x" className="w-4 h-4" />
                </button>
              </div>
              {mediaList.length === 0 ? (
                <p
                  className="text-sm"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  هیچ فایلی یافت نشد. ابتدا در بخش رسانه فایل آپلود کنید.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {mediaList
                    .filter((m: any) => m.mimetype?.startsWith("image/"))
                    .map((file: any) => (
                      <button
                        key={file.id}
                        onClick={() => selectMedia(file.url)}
                        className="aspect-square rounded-lg overflow-hidden border-2 transition-all hover:border-[var(--v-primary)]"
                        style={{
                          borderColor:
                            form.shopLogo === file.url ||
                            form.shopFavicon === file.url
                              ? "var(--v-primary)"
                              : "var(--v-border)",
                        }}
                      >
                        <img
                          src={mediaUrl(file.url)}
                          alt={file.originalName}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
