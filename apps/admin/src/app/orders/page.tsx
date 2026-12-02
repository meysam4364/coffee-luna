
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";
import JalaliDate from "@/components/JalaliDate";

interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: number;
}

interface OrderUser {
  id: number;
  name: string;
  family: string;
  email: string;
}

interface Order {
  id: number;
  orderNumber: string;
  status: string;
  paymentMethod?: string | null;
  total: number;
  subtotal: number;
  shippingCost: number;
  discount: number;
  user: OrderUser;
  items: OrderItem[];
  createdAt: string;
}

interface OrdersResponse {
  data: Order[];
  total: number;
}

const statusOptions = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "pending", label: "در انتظار پرداخت" },
  { value: "paid", label: "پرداخت شده" },
  { value: "confirmed", label: "تأیید شده" },
  { value: "processing", label: "در حال آماده سازی" },
  { value: "shipped", label: "ارسال شده" },
  { value: "delivered", label: "تحویل شده" },
  { value: "cancelled", label: "لغو شده" },
];

const statusLabels: Record<string, string> = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت شده",
  confirmed: "تأیید شده",
  processing: "در حال آماده سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

const statusBadge: Record<string, string> = {
  pending: "order-status-pending",
  paid: "order-status-paid",
  confirmed: "order-status-confirmed",
  processing: "order-status-processing",
  shipped: "order-status-shipped",
  delivered: "order-status-delivered",
  cancelled: "order-status-cancelled",
};

const statusIcons: Record<string, string> = {
  pending: "tabler:clock-hour-4",
  paid: "tabler:credit-card",
  confirmed: "tabler:circle-check",
  processing: "tabler:settings",
  shipped: "tabler:truck-delivery",
  delivered: "tabler:package-check",
  cancelled: "tabler:circle-x",
};

const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const normalizeStatus = (status?: string) =>
  (status || "pending").toLowerCase();

const formatNumber = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value || 0);

const formatMoney = (value: number) =>
  `${formatNumber(value)} ریال`;

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "خطایی رخ داد. لطفاً دوباره تلاش کنید.";
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [updatingOrders, setUpdatingOrders] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const perPage = 15;
  const totalPages = Math.ceil(total / perPage);

  // تأخیر کوتاه برای جلوگیری از ارسال درخواست با هر کاراکتر
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchOrders = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const params = new URLSearchParams();

        if (statusFilter) {
          params.set("status", statusFilter);
        }

        if (debouncedSearch) {
          params.set("search", debouncedSearch);
        }

        params.set("page", String(page));
        params.set("take", String(perPage));

        const response = await api.get<OrdersResponse>(
          `/orders/all?${params.toString()}`
        );

        const data = response?.data;
        const resultOrders = Array.isArray(data) ? data : [];
        const resultTotal = Number(response?.total ?? 0);

        setOrders(resultOrders);
        setTotal(resultTotal);

        // اگر تعداد صفحات بعد از فیلتر تغییر کرد، صفحه معتبر را نگه دار.
        const calculatedPages = Math.ceil(resultTotal / perPage);

        if (page > Math.max(1, calculatedPages)) {
          setPage(Math.max(1, calculatedPages));
        }
      } catch (err) {
        setError(getErrorMessage(err));
        setOrders([]);
        setTotal(0);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, statusFilter, debouncedSearch]
  );

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const pageStats = useMemo(() => {
    const pending = orders.filter(
      (order) => normalizeStatus(order.status) === "pending"
    ).length;

    const delivered = orders.filter(
      (order) => normalizeStatus(order.status) === "delivered"
    ).length;

    const revenue = orders
      .filter(
        (order) => normalizeStatus(order.status) === "delivered"
      )
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      pending,
      delivered,
      revenue,
    };
  }, [orders]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDebouncedSearch(search.trim());
    setPage(1);
  };

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleStatus = async (id: number, status: string) => {
    const order = orders.find((item) => item.id === id);

    if (!order || normalizeStatus(order.status) === status) return;

    const currentStatus = normalizeStatus(order.status);
    const canTransition =
      (ALLOWED_STATUS_TRANSITIONS[currentStatus] || []).includes(status) ||
      (currentStatus === "pending" &&
        order.paymentMethod?.toLowerCase() === "cod" &&
        status === "confirmed");

    if (!canTransition) return;

    setUpdatingOrders((previous) => [...previous, id]);
    setError("");
    setNotice("");

    try {
      await api.put(`/orders/${id}/status`, { status });

      setNotice(
        `وضعیت سفارش ${order.orderNumber} به «${
          statusLabels[status] || status
        }» تغییر کرد.`
      );

      await fetchOrders(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingOrders((previous) =>
        previous.filter((orderId) => orderId !== id)
      );
    }
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPage(1);
  };

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);

    return Array.from(
      { length: Math.max(0, end - start + 1) },
      (_, index) => start + index
    );
  }, [page, totalPages]);

  return (
    <div className="orders-page animate-fade-in" dir="rtl">
      <style jsx global>{`
        .orders-page {
          --orders-primary: var(--v-primary, #7367f0);
          --orders-text: var(--v-text, #333448);
          --orders-muted: var(--v-text-secondary, #85889b);
          --orders-border: var(--v-border, #e8e8f0);
          --orders-bg: var(--v-bg, #f7f7fb);
          --orders-card: var(--v-card, #fff);
          padding: 4px 0 24px;
          color: var(--orders-text);
          min-width: 0;
        }

        .orders-page * {
          box-sizing: border-box;
        }

        .orders-page button,
        .orders-page input,
        .orders-page select {
          font: inherit;
        }

        .orders-page button {
          cursor: pointer;
        }

        .orders-page button:disabled,
        .orders-page select:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .orders-page .orders-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 24px;
        }

        .orders-page .orders-heading {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .orders-page .orders-heading-icon {
          width: 53px;
          height: 53px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 16px;
          background: rgba(115, 103, 240, 0.11);
          color: var(--orders-primary);
          font-size: 27px;
        }

        .orders-page .orders-title {
          margin: 0;
          color: var(--orders-text);
          font-size: 23px;
          font-weight: 800;
          letter-spacing: -0.4px;
        }

        .orders-page .orders-subtitle {
          margin-top: 7px;
          color: var(--orders-muted);
          font-size: 12px;
          line-height: 1.8;
        }

        .orders-page .orders-total-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          padding: 11px 15px;
          border: 1px solid rgba(115, 103, 240, 0.12);
          border-radius: 12px;
          background: rgba(115, 103, 240, 0.08);
          color: var(--orders-primary);
          font-size: 12px;
          font-weight: 700;
        }

        .orders-page .orders-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }

        .orders-page .orders-stat {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 19px;
          min-width: 0;
          border: 1px solid var(--orders-border);
          border-radius: 16px;
          background: var(--orders-card);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .orders-page .orders-stat:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 22px rgba(30, 30, 70, 0.045);
        }

        .orders-page .orders-stat-icon {
          display: grid;
          place-items: center;
          width: 45px;
          height: 45px;
          flex: 0 0 auto;
          border-radius: 14px;
          font-size: 23px;
        }

        .orders-page .orders-stat-icon.purple {
          background: #f0edff;
          color: #7367f0;
        }

        .orders-page .orders-stat-icon.orange {
          background: #fff4e5;
          color: #e49a31;
        }

        .orders-page .orders-stat-icon.green {
          background: #e5f8ef;
          color: #1b9b69;
        }

        .orders-page .orders-stat-icon.blue {
          background: #eaf2ff;
          color: #4381e7;
        }

        .orders-page .orders-stat-label {
          margin-bottom: 7px;
          color: var(--orders-muted);
          font-size: 11px;
          line-height: 1.7;
        }

        .orders-page .orders-stat-value {
          font-size: 21px;
          font-weight: 800;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }

        .orders-page .orders-stat-caption {
          margin-top: 4px;
          color: var(--orders-muted);
          font-size: 10px;
        }

        .orders-page .orders-panel {
          overflow: hidden;
          border: 1px solid var(--orders-border);
          border-radius: 17px;
          background: var(--orders-card);
        }

        .orders-page .orders-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 22px;
          border-bottom: 1px solid var(--orders-border);
        }

        .orders-page .orders-panel-title {
          margin: 0;
          font-size: 15px;
          font-weight: 800;
        }

        .orders-page .orders-panel-description {
          margin-top: 6px;
          color: var(--orders-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .orders-page .orders-panel-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .orders-page .orders-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 39px;
          padding: 0 13px;
          border: 1px solid var(--orders-border);
          border-radius: 10px;
          background: var(--orders-card);
          color: var(--orders-text);
          font-size: 12px;
          font-weight: 700;
          transition: 0.2s;
          white-space: nowrap;
        }

        .orders-page .orders-btn:hover:not(:disabled) {
          border-color: var(--orders-primary);
          color: var(--orders-primary);
        }

        .orders-page .orders-btn-primary {
          border-color: var(--orders-primary);
          background: var(--orders-primary);
          color: #fff;
        }

        .orders-page .orders-btn-primary:hover:not(:disabled) {
          background: var(--orders-primary);
          color: #fff;
          filter: brightness(1.06);
        }

        .orders-page .orders-filters {
          display: grid;
          grid-template-columns: minmax(220px, 1fr) 190px auto;
          align-items: center;
          gap: 12px;
          padding: 17px 22px;
          border-bottom: 1px solid var(--orders-border);
        }

        .orders-page .orders-search {
          position: relative;
          min-width: 0;
        }

        .orders-page .orders-search-icon {
          position: absolute;
          top: 50%;
          right: 13px;
          transform: translateY(-50%);
          color: var(--orders-muted);
          font-size: 18px;
          pointer-events: none;
        }

        .orders-page .orders-search-input {
          width: 100%;
          height: 43px;
          padding: 0 40px 0 13px;
          border: 1px solid var(--orders-border);
          border-radius: 11px;
          background: var(--orders-card);
          color: var(--orders-text);
          outline: none;
          font-size: 12px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .orders-page .orders-search-input:focus {
          border-color: var(--orders-primary);
          box-shadow: 0 0 0 3px rgba(115, 103, 240, 0.09);
        }

        .orders-page .orders-select {
          width: 100%;
          min-width: 0;
          height: 43px;
          padding: 0 11px;
          border: 1px solid var(--orders-border);
          border-radius: 11px;
          background: var(--orders-card);
          color: var(--orders-text);
          outline: none;
          font-size: 12px;
        }

        .orders-page .orders-select:focus {
          border-color: var(--orders-primary);
        }

        .orders-page .orders-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .orders-page .orders-table {
          width: 100%;
          border-collapse: collapse;
          text-align: right;
          white-space: nowrap;
        }

        .orders-page .orders-table thead th {
          padding: 15px 18px;
          background: color-mix(in srgb, var(--orders-bg) 75%, white);
          color: var(--orders-muted);
          font-size: 11px;
          font-weight: 700;
        }

        .orders-page .orders-table tbody td {
          padding: 15px 18px;
          border-top: 1px solid var(--orders-border);
          font-size: 12px;
          vertical-align: middle;
        }

        .orders-page .orders-table tbody tr {
          transition: background 0.15s;
        }

        .orders-page .orders-table tbody tr:hover {
          background: color-mix(
            in srgb,
            var(--orders-primary) 3%,
            var(--orders-card)
          );
        }

        .orders-page .orders-id {
          color: var(--orders-muted);
          font-size: 11px;
        }

        .orders-page .orders-number-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: var(--orders-primary);
          font-size: 12px;
          font-weight: 800;
          text-decoration: none;
        }

        .orders-page .orders-number-link:hover {
          text-decoration: underline;
        }

        .orders-page .orders-customer {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 155px;
        }

        .orders-page .orders-avatar {
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          width: 37px;
          height: 37px;
          border-radius: 12px;
          background: rgba(115, 103, 240, 0.1);
          color: var(--orders-primary);
          font-size: 18px;
        }

        .orders-page .orders-customer-name {
          margin-bottom: 4px;
          color: var(--orders-text);
          font-size: 12px;
          font-weight: 700;
        }

        .orders-page .orders-customer-email {
          max-width: 180px;
          overflow: hidden;
          color: var(--orders-muted);
          font-size: 10px;
          text-overflow: ellipsis;
          direction: ltr;
          text-align: right;
        }

        .orders-page .orders-quantity {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--orders-text);
          font-weight: 700;
        }

        .orders-page .orders-quantity-icon {
          color: var(--orders-muted);
          font-size: 16px;
        }

        .orders-page .orders-money {
          color: var(--orders-text);
          font-weight: 800;
        }

        .orders-page .orders-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 7px 10px;
          border-radius: 30px;
          font-size: 10px;
          font-weight: 800;
        }

        .orders-page .order-status-pending {
          background: #fff4df;
          color: #b77a13;
        }

        .orders-page .order-status-confirmed {
          background: #e8f3ff;
          color: #347bc9;
        }

        .orders-page .order-status-processing {
          background: #f0edff;
          color: #6a59d9;
        }

        .orders-page .order-status-shipped {
          background: #e8f5fa;
          color: #2785a0;
        }

        .orders-page .order-status-delivered {
          background: #e5f8ee;
          color: #168558;
        }

        .orders-page .order-status-cancelled {
          background: #fff0f1;
          color: #cb4b5a;
        }

        .orders-page .orders-date {
          color: var(--orders-muted);
          font-size: 11px;
        }

        .orders-page .orders-status-select {
          width: auto;
          min-width: 120px;
          max-width: 155px;
          height: 35px;
          padding: 0 8px;
          border: 1px solid var(--orders-border);
          border-radius: 9px;
          background: var(--orders-card);
          color: var(--orders-text);
          font-size: 11px;
          outline: none;
        }

        .orders-page .orders-status-select:focus {
          border-color: var(--orders-primary);
        }

        .orders-page .orders-loading {
          padding: 55px 20px;
          text-align: center;
          color: var(--orders-muted);
          font-size: 12px;
        }

        .orders-page .orders-loading-icon {
          display: block;
          margin: 0 auto 13px;
          color: var(--orders-primary);
          font-size: 27px;
        }

        .orders-page .orders-skeleton {
          height: 52px;
          margin: 12px 18px;
          border-radius: 10px;
          background: var(--orders-bg);
          animation: orders-pulse 1.4s ease-in-out infinite;
        }

        @keyframes orders-pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.45;
          }
        }

        .orders-page .orders-empty {
          padding: 55px 20px;
          text-align: center;
        }

        .orders-page .orders-empty-icon {
          display: grid;
          place-items: center;
          width: 68px;
          height: 68px;
          margin: 0 auto 15px;
          border-radius: 21px;
          background: var(--orders-bg);
          color: var(--orders-muted);
          font-size: 30px;
        }

        .orders-page .orders-empty-title {
          margin-bottom: 8px;
          color: var(--orders-text);
          font-size: 14px;
          font-weight: 800;
        }

        .orders-page .orders-empty-description {
          margin-bottom: 17px;
          color: var(--orders-muted);
          font-size: 12px;
          line-height: 1.9;
        }

        .orders-page .orders-alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          margin-bottom: 16px;
          border: 1px solid;
          border-radius: 12px;
          font-size: 12px;
          line-height: 1.8;
        }

        .orders-page .orders-alert-error {
          border-color: #ffd4d8;
          background: #fff1f2;
          color: #b83f4d;
        }

        .orders-page .orders-alert-success {
          border-color: #c9efdd;
          background: #eaf9f1;
          color: #147a57;
        }

        .orders-page .orders-alert-close {
          display: grid;
          place-items: center;
          width: 26px;
          height: 26px;
          flex: 0 0 auto;
          margin-right: auto;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: inherit;
          font-size: 16px;
        }

        .orders-page .orders-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 16px 21px;
          border-top: 1px solid var(--orders-border);
          color: var(--orders-muted);
          font-size: 11px;
        }

        .orders-page .orders-pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 20px;
        }

        .orders-page .orders-page-btn {
          display: grid;
          place-items: center;
          min-width: 36px;
          height: 36px;
          padding: 0 9px;
          border: 1px solid var(--orders-border);
          border-radius: 10px;
          background: var(--orders-card);
          color: var(--orders-text);
          font-size: 11px;
          font-weight: 700;
          transition: 0.2s;
        }

        .orders-page .orders-page-btn:hover:not(:disabled) {
          border-color: var(--orders-primary);
          color: var(--orders-primary);
        }

        .orders-page .orders-page-btn.active {
          border-color: var(--orders-primary);
          background: var(--orders-primary);
          color: #fff;
          box-shadow: 0 4px 12px rgba(115, 103, 240, 0.2);
        }

        .orders-page .orders-page-ellipsis {
          padding: 0 4px;
          color: var(--orders-muted);
        }

        .orders-page .orders-spin {
          animation: orders-rotate 1s linear infinite;
        }

        @keyframes orders-rotate {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1100px) {
          .orders-page .orders-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .orders-page .orders-filters {
            grid-template-columns: minmax(180px, 1fr) 170px;
          }

          .orders-page .orders-filter-reset {
            grid-column: 1 / -1;
            justify-self: start;
          }
        }

        @media (max-width: 600px) {
          .orders-page .orders-header {
            align-items: flex-start;
          }

          .orders-page .orders-title {
            font-size: 19px;
          }

          .orders-page .orders-heading-icon {
            width: 44px;
            height: 44px;
            font-size: 23px;
          }

          .orders-page .orders-total-pill {
            padding: 9px;
            font-size: 10px;
          }

          .orders-page .orders-stats {
            gap: 9px;
          }

          .orders-page .orders-stat {
            gap: 9px;
            padding: 13px 10px;
          }

          .orders-page .orders-stat-icon {
            width: 37px;
            height: 37px;
            border-radius: 11px;
            font-size: 19px;
          }

          .orders-page .orders-stat-value {
            font-size: 17px;
          }

          .orders-page .orders-stat-label {
            font-size: 10px;
          }

          .orders-page .orders-panel-head {
            align-items: flex-start;
            padding: 15px;
          }

          .orders-page .orders-panel-description {
            max-width: 220px;
          }

          .orders-page .orders-btn {
            min-height: 36px;
            padding: 0 9px;
            font-size: 11px;
          }

          .orders-page .orders-filters {
            grid-template-columns: 1fr;
            padding: 14px;
          }

          .orders-page .orders-filter-reset {
            grid-column: auto;
            justify-self: stretch;
          }

          .orders-page .orders-filter-reset .orders-btn {
            width: 100%;
          }

          .orders-page .orders-footer {
            align-items: flex-start;
            flex-direction: column;
            padding: 14px;
          }
        }
          /* =========================
   Orders Page - Premium UI
========================= */

.orders-page {
  padding: 10px 0 32px;
}

/* Header */
.orders-page .orders-header {
  position: relative;
  padding: 22px 24px;
  margin-bottom: 22px;
  border: 1px solid var(--orders-border);
  border-radius: 20px;
  background:
    radial-gradient(
      circle at 5% 0%,
      rgba(115, 103, 240, 0.12),
      transparent 35%
    ),
    var(--orders-card);
  box-shadow: 0 5px 24px rgba(35, 35, 75, 0.035);
}

.orders-page .orders-heading {
  gap: 16px;
}

.orders-page .orders-heading-icon {
  width: 58px;
  height: 58px;
  border: 1px solid rgba(115, 103, 240, 0.13);
  border-radius: 18px;
  background: linear-gradient(145deg, #f1efff, #e7e3ff);
  box-shadow: 0 5px 14px rgba(115, 103, 240, 0.1);
}

.orders-page .orders-title {
  font-size: 24px;
  letter-spacing: -0.7px;
}

.orders-page .orders-subtitle {
  margin-top: 8px;
  font-size: 12px;
}

.orders-page .orders-total-pill {
  padding: 12px 17px;
  border-radius: 13px;
  background: linear-gradient(
    135deg,
    rgba(115, 103, 240, 0.12),
    rgba(115, 103, 240, 0.06)
  );
  box-shadow: inset 0 0 0 1px rgba(115, 103, 240, 0.04);
}

/* Statistics */
.orders-page .orders-stats {
  gap: 15px;
  margin-bottom: 24px;
}

.orders-page .orders-stat {
  position: relative;
  overflow: hidden;
  min-height: 112px;
  padding: 20px;
  border-radius: 18px;
  box-shadow: 0 3px 14px rgba(35, 35, 75, 0.025);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    border-color 0.25s ease;
}

.orders-page .orders-stat::after {
  content: "";
  position: absolute;
  left: -23px;
  bottom: -34px;
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background: rgba(115, 103, 240, 0.035);
  pointer-events: none;
}

.orders-page .orders-stat:hover {
  transform: translateY(-4px);
  border-color: rgba(115, 103, 240, 0.2);
  box-shadow: 0 12px 28px rgba(35, 35, 75, 0.07);
}

.orders-page .orders-stat-icon {
  width: 49px;
  height: 49px;
  border-radius: 15px;
  font-size: 24px;
}

.orders-page .orders-stat-icon.purple {
  background: linear-gradient(145deg, #f0edff, #e8e3ff);
}

.orders-page .orders-stat-icon.orange {
  background: linear-gradient(145deg, #fff6e8, #ffedd0);
}

.orders-page .orders-stat-icon.green {
  background: linear-gradient(145deg, #e9fbf2, #d8f5e7);
}

.orders-page .orders-stat-icon.blue {
  background: linear-gradient(145deg, #edf4ff, #dfebff);
}

.orders-page .orders-stat-label {
  font-size: 11px;
  font-weight: 600;
}

.orders-page .orders-stat-value {
  font-size: 23px;
  letter-spacing: -0.5px;
}

.orders-page .orders-stat-caption {
  font-size: 10px;
}

/* Main panel */
.orders-page .orders-panel {
  border-radius: 19px;
  box-shadow: 0 5px 22px rgba(35, 35, 75, 0.035);
}

.orders-page .orders-panel-head {
  padding: 21px 23px;
  background: linear-gradient(
    180deg,
    rgba(115, 103, 240, 0.025),
    transparent
  );
}

.orders-page .orders-panel-title {
  font-size: 16px;
  letter-spacing: -0.3px;
}

.orders-page .orders-panel-description {
  font-size: 11px;
}

/* Buttons */
.orders-page .orders-btn {
  min-height: 41px;
  padding: 0 15px;
  border-radius: 11px;
  transition: all 0.2s ease;
}

.orders-page .orders-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(115, 103, 240, 0.1);
}

.orders-page .orders-btn-primary {
  box-shadow: 0 4px 12px rgba(115, 103, 240, 0.2);
}

/* Filters */
.orders-page .orders-filters {
  gap: 13px;
  padding: 19px 22px;
  background: rgba(247, 247, 251, 0.38);
}

.orders-page .orders-search-input,
.orders-page .orders-select {
  height: 45px;
  border-radius: 12px;
  background-color: var(--orders-card);
}

.orders-page .orders-search-input::placeholder {
  color: #a5a6b5;
}

.orders-page .orders-search-input:focus,
.orders-page .orders-select:focus {
  border-color: var(--orders-primary);
  box-shadow: 0 0 0 3px rgba(115, 103, 240, 0.09);
}

/* Table */
.orders-page .orders-table-wrap {
  scrollbar-width: thin;
  scrollbar-color: #c9c5f8 transparent;
}

.orders-page .orders-table {
  min-width: 1050px;
}

.orders-page .orders-table thead {
  position: sticky;
  top: 0;
  z-index: 1;
}

.orders-page .orders-table thead th {
  padding: 16px 18px;
  background: #f8f8fc;
  border-bottom: 1px solid var(--orders-border);
  color: #77798e;
  font-size: 11px;
  letter-spacing: -0.1px;
}

.orders-page .orders-table tbody td {
  padding: 17px 18px;
  font-size: 12px;
}

.orders-page .orders-table tbody tr {
  transition: background 0.18s ease;
}

.orders-page .orders-table tbody tr:hover {
  background: rgba(115, 103, 240, 0.045);
}

.orders-page .orders-id {
  display: inline-block;
  padding: 5px 8px;
  border-radius: 7px;
  background: var(--orders-bg);
  font-weight: 700;
}

.orders-page .orders-number-link {
  padding: 6px 9px;
  border-radius: 8px;
  background: rgba(115, 103, 240, 0.065);
  transition: all 0.2s ease;
}

.orders-page .orders-number-link:hover {
  background: rgba(115, 103, 240, 0.13);
  text-decoration: none;
}

.orders-page .orders-customer {
  gap: 11px;
}

.orders-page .orders-avatar {
  width: 39px;
  height: 39px;
  border: 1px solid rgba(115, 103, 240, 0.1);
  border-radius: 13px;
}

.orders-page .orders-customer-name {
  font-size: 12px;
}

.orders-page .orders-money {
  font-size: 12px;
  color: #24243a;
}

/* Status badges */
.orders-page .orders-status {
  min-width: 91px;
  padding: 8px 11px;
  border: 1px solid transparent;
  border-radius: 9px;
}

.orders-page .order-status-pending {
  border-color: #f7e5bd;
}

.orders-page .order-status-confirmed {
  border-color: #d5e8ff;
}

.orders-page .order-status-processing {
  border-color: #e1dcff;
}

.orders-page .order-status-shipped {
  border-color: #d5edf3;
}

.orders-page .order-status-delivered {
  border-color: #cceedd;
}

.orders-page .order-status-cancelled {
  border-color: #f8d9dd;
}

.orders-page .orders-status-select {
  min-width: 125px;
  height: 37px;
  padding: 0 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.orders-page .orders-status-select:hover {
  border-color: rgba(115, 103, 240, 0.5);
}

.orders-page .orders-status-select:focus {
  box-shadow: 0 0 0 3px rgba(115, 103, 240, 0.08);
}

/* Loading and empty state */
.orders-page .orders-skeleton {
  height: 58px;
  margin: 13px 18px;
  border: 1px solid rgba(115, 103, 240, 0.035);
  background: linear-gradient(
    90deg,
    #f2f2f8 25%,
    #eae9f5 50%,
    #f2f2f8 75%
  );
  background-size: 200% 100%;
  animation: orders-shimmer 1.5s infinite linear;
}

@keyframes orders-shimmer {
  to {
    background-position: -200% 0;
  }
}

.orders-page .orders-empty {
  padding: 65px 20px;
}

.orders-page .orders-empty-icon {
  width: 76px;
  height: 76px;
  border: 1px solid var(--orders-border);
  border-radius: 23px;
  background: linear-gradient(145deg, #f5f4ff, #efeff8);
  color: var(--orders-primary);
}

/* Notifications */
.orders-page .orders-alert {
  padding: 14px 16px;
  margin-bottom: 18px;
  border-radius: 13px;
  box-shadow: 0 3px 12px rgba(35, 35, 75, 0.025);
}

/* Footer and pagination */
.orders-page .orders-footer {
  padding: 17px 22px;
  background: rgba(247, 247, 251, 0.45);
}

.orders-page .orders-pagination {
  gap: 7px;
  margin-top: 22px;
}

.orders-page .orders-page-btn {
  min-width: 38px;
  height: 38px;
  border-radius: 11px;
}

.orders-page .orders-page-btn.active {
  box-shadow: 0 5px 13px rgba(115, 103, 240, 0.23);
}

/* Responsive */
@media (max-width: 1100px) {
  .orders-page .orders-stats {
    gap: 12px;
  }

  .orders-page .orders-stat {
    min-height: 100px;
  }
}

@media (max-width: 768px) {
  .orders-page .orders-header {
    padding: 17px;
    border-radius: 16px;
  }

  .orders-page .orders-panel {
    border-radius: 15px;
  }

  .orders-page .orders-panel-head {
    padding: 16px;
  }

  .orders-page .orders-filters {
    padding: 14px;
  }

  .orders-page .orders-table {
    min-width: 1000px;
  }
}

@media (max-width: 600px) {
  .orders-page {
    padding-top: 4px;
  }

  .orders-page .orders-header {
    flex-direction: column;
    gap: 15px;
  }

  .orders-page .orders-total-pill {
    align-self: flex-start;
  }

  .orders-page .orders-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .orders-page .orders-stat {
    min-height: 94px;
    padding: 12px 10px;
  }

  .orders-page .orders-stat-value {
    font-size: 18px;
  }

  .orders-page .orders-panel-head {
    flex-wrap: wrap;
  }

  .orders-page .orders-panel-actions {
    width: 100%;
  }

  .orders-page .orders-panel-actions .orders-btn {
    width: 100%;
  }

  .orders-page .orders-footer {
    gap: 9px;
  }

  .orders-page .orders-pagination {
    gap: 5px;
  }

  .orders-page .orders-page-btn {
    min-width: 34px;
    height: 34px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .orders-page *,
  .orders-page *::before,
  .orders-page *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
      `}</style>

      {/* Header */}
      <header className="orders-header">
        <div className="orders-heading">
          <div className="orders-heading-icon">
            <Icon icon="tabler:shopping-bag" />
          </div>

          <div>
            <h1 className="orders-title">مدیریت سفارشات</h1>
            <p className="orders-subtitle">
              مشاهده، پیگیری و مدیریت سفارش‌های فروشگاه
            </p>
          </div>
        </div>

        <div className="orders-total-pill">
          <Icon icon="tabler:receipt" width="18" />
          مجموع سفارش‌ها: {formatNumber(total)}
        </div>
      </header>

      {/* Notifications */}
      {error && (
        <div className="orders-alert orders-alert-error" role="alert">
          <Icon icon="tabler:alert-triangle" width="19" />
          <span>{error}</span>
          <button
            type="button"
            className="orders-alert-close"
            onClick={() => setError("")}
            aria-label="بستن پیام خطا"
          >
            <Icon icon="tabler:x" />
          </button>
        </div>
      )}

      {notice && (
        <div className="orders-alert orders-alert-success" role="status">
          <Icon icon="tabler:circle-check" width="19" />
          <span>{notice}</span>
          <button
            type="button"
            className="orders-alert-close"
            onClick={() => setNotice("")}
            aria-label="بستن پیام"
          >
            <Icon icon="tabler:x" />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <section className="orders-stats">
        <div className="orders-stat">
          <div className="orders-stat-icon purple">
            <Icon icon="tabler:shopping-cart" />
          </div>
          <div>
            <div className="orders-stat-label">کل سفارش‌ها</div>
            <div className="orders-stat-value">{formatNumber(total)}</div>
            <div className="orders-stat-caption">مطابق فیلتر فعلی</div>
          </div>
        </div>

        <div className="orders-stat">
          <div className="orders-stat-icon orange">
            <Icon icon="tabler:clock-hour-4" />
          </div>
          <div>
            <div className="orders-stat-label">در انتظار</div>
            <div className="orders-stat-value">
              {formatNumber(pageStats.pending)}
            </div>
            <div className="orders-stat-caption">در صفحه فعلی</div>
          </div>
        </div>

        <div className="orders-stat">
          <div className="orders-stat-icon green">
            <Icon icon="tabler:package-check" />
          </div>
          <div>
            <div className="orders-stat-label">تحویل شده</div>
            <div className="orders-stat-value">
              {formatNumber(pageStats.delivered)}
            </div>
            <div className="orders-stat-caption">در صفحه فعلی</div>
          </div>
        </div>

        <div className="orders-stat">
          <div className="orders-stat-icon blue">
            <Icon icon="tabler:wallet" />
          </div>
          <div>
            <div className="orders-stat-label">مبلغ سفارش‌های تحویل‌شده</div>
            <div className="orders-stat-value">
              {formatNumber(pageStats.revenue)}
            </div>
            <div className="orders-stat-caption">ریال، در صفحه فعلی</div>
          </div>
        </div>
      </section>

      {/* Orders table */}
      <section className="orders-panel">
        <div className="orders-panel-head">
          <div>
            <h2 className="orders-panel-title">فهرست سفارش‌ها</h2>
            <p className="orders-panel-description">
              برای مشاهده جزئیات روی شماره سفارش کلیک کنید.
            </p>
          </div>

          <div className="orders-panel-actions">
            <button
              type="button"
              className="orders-btn"
              onClick={() => void fetchOrders(true)}
              disabled={loading || refreshing}
            >
              <Icon
                icon="tabler:refresh"
                className={refreshing ? "orders-spin" : ""}
                width="17"
              />
              <span className="hidden sm:inline">بروزرسانی</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <form
          className="orders-filters"
          onSubmit={handleSearch}
        >
          <div className="orders-search">
            <Icon
              icon="tabler:search"
              className="orders-search-icon"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجوی شماره سفارش یا مشتری..."
              className="orders-search-input"
              aria-label="جست‌وجوی سفارش"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => handleStatusFilter(event.target.value)}
            className="orders-select"
            aria-label="فیلتر وضعیت سفارش"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="orders-filter-reset">
            <button
              type="button"
              className="orders-btn"
              onClick={clearFilters}
            >
              <Icon icon="tabler:filter-x" width="17" />
              پاک کردن فیلترها
            </button>
          </div>
        </form>

        {loading ? (
          <div aria-label="در حال بارگذاری سفارش‌ها">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="orders-skeleton" key={index} />
            ))}
            <div className="orders-loading">
              در حال دریافت اطلاعات سفارش‌ها...
            </div>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty">
            <div className="orders-empty-icon">
              <Icon icon="tabler:shopping-cart-off" />
            </div>

            <div className="orders-empty-title">
              سفارشی پیدا نشد
            </div>

            <div className="orders-empty-description">
              سفارش مطابق عبارت جست‌وجو یا فیلتر انتخاب‌شده وجود ندارد.
            </div>

            {(search || statusFilter) && (
              <button
                type="button"
                className="orders-btn orders-btn-primary"
                onClick={clearFilters}
              >
                <Icon icon="tabler:filter-x" width="17" />
                پاک کردن فیلترها
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="orders-table-wrap">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>شناسه</th>
                    <th>شماره سفارش</th>
                    <th>مشتری</th>
                    <th>تعداد کالا</th>
                    <th>مبلغ نهایی</th>
                    <th>وضعیت</th>
                    <th>تاریخ ثبت</th>

                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => {
                    const status = normalizeStatus(order.status);
                    const quantity = (order.items ?? []).reduce(
                      (sum, item) => sum + Number(item.quantity || 0),
                      0
                    );

                    const isUpdating = updatingOrders.includes(order.id);
                    const customerName =
  [order.user?.name, order.user?.family].filter(Boolean).join(" ") ||
  "مشتری بدون نام";
                    const customerEmail = order.user?.email || "";

                    return (
                      <tr key={order.id}>
                        <td>
                          <span className="orders-id">
                            #{formatNumber(order.id)}
                          </span>
                        </td>

                        <td>
                          <a
                            href={`/admin/orders/${order.id}`}
                            className="orders-number-link"
                          >
                            {order.orderNumber || `ORD-${order.id}`}
                            <Icon icon="tabler:external-link" width="14" />
                          </a>
                        </td>

                        <td>
                          <div className="orders-customer">
                            <div className="orders-avatar">
                              <Icon icon="tabler:user-circle" />
                            </div>

                            <div>
                              <div className="orders-customer-name">
                                {customerName}
                              </div>
                              {customerEmail && (
                                <div className="orders-customer-email">
                                  {customerEmail}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="orders-quantity">
                            <Icon
                              icon="tabler:package"
                              className="orders-quantity-icon"
                            />
                            {formatNumber(quantity)}
                          </span>
                        </td>

                        <td>
                          <span className="orders-money">
                            {formatMoney(Number(order.total || 0))}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`orders-status ${
                              statusBadge[status] || "order-status-shipped"
                            }`}
                          >
                            <Icon
                              icon={statusIcons[status] || "tabler:help-circle"}
                              width="14"
                            />
                            {statusLabels[status] || order.status}
                          </span>
                        </td>

                        <td>
                          <div className="orders-date">
                            <JalaliDate
                              date={order.createdAt}
                              showTime
                            />
                          </div>
                        </td>


                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="orders-footer">
              <span>
                نمایش {formatNumber(orders.length)} سفارش از{" "}
                {formatNumber(total)} سفارش
              </span>

              <span>
                صفحه {formatNumber(page)} از {formatNumber(Math.max(1, totalPages))}
              </span>
            </div>
          </>
        )}
      </section>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <nav
          className="orders-pagination"
          aria-label="صفحه‌بندی سفارش‌ها"
        >
          <button
            type="button"
            className="orders-page-btn"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            aria-label="صفحه قبلی"
          >
            <Icon icon="tabler:chevron-right" width="18" />
          </button>

          {pageNumbers[0] > 1 && (
            <>
              <button
                type="button"
                className="orders-page-btn"
                onClick={() => setPage(1)}
              >
                ۱
              </button>
              {pageNumbers[0] > 2 && (
                <span className="orders-page-ellipsis">…</span>
              )}
            </>
          )}

          {pageNumbers.map((pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              onClick={() => setPage(pageNumber)}
              className={`orders-page-btn ${
                page === pageNumber ? "active" : ""
              }`}
              aria-current={page === pageNumber ? "page" : undefined}
            >
              {formatNumber(pageNumber)}
            </button>
          ))}

          {pageNumbers[pageNumbers.length - 1] < totalPages && (
            <>
              {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                <span className="orders-page-ellipsis">…</span>
              )}
              <button
                type="button"
                className="orders-page-btn"
                onClick={() => setPage(totalPages)}
              >
                {formatNumber(totalPages)}
              </button>
            </>
          )}

          <button
            type="button"
            className="orders-page-btn"
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
            disabled={page >= totalPages}
            aria-label="صفحه بعدی"
          >
            <Icon icon="tabler:chevron-left" width="18" />
          </button>
        </nav>
      )}
    </div>
  );
}
