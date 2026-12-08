"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Download,
  LogOut,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { ALL_ORDER_STATUSES, formatINR } from "@/lib/format";
import { AdminPermissionKey, AdminSessionUser } from "@/lib/types";

const PERMISSION_KEYS: AdminPermissionKey[] = [
  "products",
  "categories",
  "stock",
  "orders",
  "customers",
  "reviews",
  "coupons",
  "content",
  "reports",
  "backups",
];

type TabKey =
  | "overview"
  | "orders"
  | "cancellations"
  | "products"
  | "categories"
  | "coupons"
  | "reviews"
  | "settings"
  | "subadmins"
  | "backups";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminSessionUser | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);

  const [metrics, setMetrics] = useState<Record<string, number>>({});
  const [notifications, setNotifications] = useState<Record<string, unknown>[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevUnreadRef = useRef<number>(0);

  // Module data states
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");

  const [cancellations, setCancellations] = useState<Record<string, unknown>[]>([]);
  const [products, setProducts] = useState<Record<string, unknown>[]>([]);
  const [categories, setCategories] = useState<Record<string, unknown>[]>([]);
  const [coupons, setCoupons] = useState<Record<string, unknown>[]>([]);
  const [reviews, setReviews] = useState<Record<string, unknown>[]>([]);
  const [settingsForm, setSettingsForm] = useState<Record<string, unknown>>({});
  const [subAdmins, setSubAdmins] = useState<Record<string, unknown>[]>([]);

  // New Category
  const [newCatName, setNewCatName] = useState("");

  // New Product
  const [newProd, setNewProd] = useState({
    name: "",
    sku: "",
    category_id: "",
    original_price: "",
    discounted_price: "",
    description: "",
    image_url: "",
    is_new_arrival: true,
    is_best_seller: false,
    is_featured: false,
    color_name: "Black",
    color_hex: "#141414",
    size: "M",
    stock_quantity: "5",
  });

  // New Coupon
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount_type: "percentage",
    discount_value: "10",
    min_order_amount: "0",
    max_uses: "",
  });

  // New Sub-Admin
  const [newSub, setNewSub] = useState({
    username: "",
    password: "",
    fullName: "",
    permissions: ["orders", "products"] as string[],
  });

  // Bulk Excel Upload
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResult, setBulkResult] = useState<string | null>(null);

  // Edit Product state
  const [editingProduct, setEditingProduct] = useState<Record<string, unknown> | null>(null);

  const playAlertTone = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // ignore audio context block
    }
  };

  const loadDashboard = useCallback(async () => {
    const res = await fetch("/api/admin/dashboard");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = await res.json();
    if (data.admin) {
      setAdmin(data.admin);
      setMetrics(data.metrics ?? {});
      setNotifications(data.notifications ?? []);
      const nextUnread = Number(data.unreadNotifications ?? 0);
      if (nextUnread > prevUnreadRef.current && prevUnreadRef.current !== 0) {
        playAlertTone();
      }
      prevUnreadRef.current = nextUnread;
      setUnreadCount(nextUnread);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 25000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const loadTabData = useCallback(
    async (tab: TabKey) => {
      if (tab === "orders") {
        const res = await fetch(
          `/api/admin/orders?status=${encodeURIComponent(
            orderStatusFilter
          )}&q=${encodeURIComponent(orderSearch)}`
        );
        const data = await res.json();
        setOrders(data.orders ?? []);
      } else if (tab === "cancellations") {
        const res = await fetch("/api/admin/cancellations");
        const data = await res.json();
        setCancellations(data.requests ?? []);
      } else if (tab === "products") {
        const [pRes, cRes] = await Promise.all([
          fetch("/api/admin/products"),
          fetch("/api/admin/categories"),
        ]);
        const [pData, cData] = await Promise.all([pRes.json(), cRes.json()]);
        setProducts(pData.products ?? []);
        setCategories(cData.categories ?? []);
      } else if (tab === "categories") {
        const res = await fetch("/api/admin/categories");
        const data = await res.json();
        setCategories(data.categories ?? []);
      } else if (tab === "coupons") {
        const res = await fetch("/api/admin/coupons");
        const data = await res.json();
        setCoupons(data.coupons ?? []);
      } else if (tab === "reviews") {
        const res = await fetch("/api/admin/reviews");
        const data = await res.json();
        setReviews(data.reviews ?? []);
      } else if (tab === "settings") {
        const res = await fetch("/api/admin/settings");
        const data = await res.json();
        setSettingsForm(data.settings ?? {});
      } else if (tab === "subadmins") {
        const res = await fetch("/api/admin/subadmins");
        const data = await res.json();
        setSubAdmins(data.admins ?? []);
      }
    },
    [orderSearch, orderStatusFilter]
  );

  useEffect(() => {
    if (admin) {
      loadTabData(activeTab);
    }
  }, [admin, activeTab, loadTabData]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
  };

  const hasPerm = (perm?: AdminPermissionKey, mainOnly = false) => {
    if (!admin) return false;
    if (admin.isMainAdmin) return true;
    if (mainOnly) return false;
    if (!perm) return true;
    return admin.permissions.includes(perm);
  };

  const handleConfirmOrder = async (orderId: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action: "confirm" }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Failed to confirm order");
    } else {
      loadTabData("orders");
      loadDashboard();
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action: "update_status", newStatus }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Failed to update status");
    else loadTabData("orders");
  };

  const handleWhatsAppCustomer = async (orderId: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action: "contact_whatsapp" }),
    });
    const data = await res.json();
    if (data.url) window.open(data.url, "_blank", "noopener,noreferrer");
  };

  const handleCancellationDecision = async (
    requestId: string,
    action: "approve" | "reject"
  ) => {
    const res = await fetch("/api/admin/cancellations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Action failed");
    else {
      loadTabData("cancellations");
      loadDashboard();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName }),
    });
    if (res.ok) {
      setNewCatName("");
      loadTabData("categories");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await fetch("/api/admin/categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (res.status === 409 && data.requiresReassignment) {
      if (
        confirm(
          `This category has ${data.productCount} product(s). Proceed with unlinking products and deleting?`
        )
      ) {
        await fetch("/api/admin/categories", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, forceDelete: true }),
        });
        loadTabData("categories");
      }
    } else {
      loadTabData("categories");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProd.name,
        sku: newProd.sku,
        category_id: newProd.category_id || null,
        original_price: Number(newProd.original_price),
        discounted_price: Number(newProd.discounted_price || newProd.original_price),
        description: newProd.description,
        image_url: newProd.image_url,
        is_new_arrival: newProd.is_new_arrival,
        is_best_seller: newProd.is_best_seller,
        is_featured: newProd.is_featured,
        images: newProd.image_url
          ? [{ image_url: newProd.image_url, view_type: "front" }]
          : [],
        variants: [
          {
            color_name: newProd.color_name,
            color_hex: newProd.color_hex,
            size: newProd.size,
            stock_quantity: Number(newProd.stock_quantity),
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Failed to create product");
    else {
      setNewProd({ ...newProd, name: "", sku: "", description: "", image_url: "" });
      loadTabData("products");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCoupon),
    });
    if (res.ok) {
      setNewCoupon({
        code: "",
        discount_type: "percentage",
        discount_value: "10",
        min_order_amount: "0",
        max_uses: "",
      });
      loadTabData("coupons");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) alert("Website settings saved.");
  };

  const handleCreateSubAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/subadmins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSub),
    });
    const data = await res.json();
    if (!res.ok) alert(data.error || "Failed");
    else {
      setNewSub({ username: "", password: "", fullName: "", permissions: ["orders"] });
      loadTabData("subadmins");
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkUploading(true);
    setBulkResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/products/bulk", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setBulkResult(`Error: ${data.error || "Bulk upload failed"}`);
      } else {
        setBulkResult(
          `Imported ${data.productsCreated} product(s) and ${data.variantsUpserted} variant(s).${
            data.rowErrors?.length ? ` Warnings: ${data.rowErrors.join(" | ")}` : ""
          }`
        );
        loadTabData("products");
      }
    } catch {
      setBulkResult("Network error during bulk upload.");
    } finally {
      setBulkUploading(false);
      e.target.value = "";
    }
  };

  if (loading || !admin) {
    return (
      <div className="min-h-screen bg-white text-black flex items-center justify-center text-sm">
        Loading Admin Workspace...
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; show: boolean }[] = [
    { key: "overview", label: "Overview", show: true },
    { key: "orders", label: "Orders", show: hasPerm("orders") },
    { key: "cancellations", label: "Cancellations", show: hasPerm("orders") },
    { key: "products", label: "Products", show: hasPerm("products") },
    { key: "categories", label: "Categories", show: hasPerm("categories") },
    { key: "coupons", label: "Coupons", show: hasPerm("coupons") },
    { key: "reviews", label: "Reviews", show: hasPerm("reviews") },
    { key: "settings", label: "Settings", show: hasPerm("content") },
    { key: "subadmins", label: "Sub-Admins", show: hasPerm(undefined, true) },
    { key: "backups", label: "Reports & Backups", show: hasPerm("backups") },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-black">
      <header className="bg-black text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.22em]">
            THE VOTEX MEN · ADMIN
          </span>
          <span className="text-[11px] text-neutral-400">
            {admin.fullName} ({admin.isMainAdmin ? "Main Admin" : "Sub-Admin"})
          </span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/admin/notifications", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ markAll: true }),
              });
              loadDashboard();
            }}
            className="relative p-1.5 hover:opacity-75"
            title="Mark notifications read"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 rounded-full bg-white text-black text-[9px] font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          <Link href="/" className="text-xs uppercase tracking-[0.14em] hover:opacity-75">
            Storefront
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] hover:opacity-75"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="bg-white border-b border-neutral-200 px-6 flex gap-2 overflow-x-auto">
        {tabs
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`shrink-0 px-4 py-3.5 text-xs font-medium uppercase tracking-[0.14em] border-b-2 transition-colors ${
                activeTab === t.key
                  ? "border-black text-black"
                  : "border-transparent text-neutral-500 hover:text-black"
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      <main className="mx-auto max-w-[1440px] p-6 space-y-8">
        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white border border-neutral-200 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  Confirmed Sales
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {formatINR(metrics.confirmedSales)}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  Pending WhatsApp
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {metrics.pendingOrders ?? 0}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  Total Orders
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {metrics.totalOrders ?? 0}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                  Low / Out of Stock
                </p>
                <p className="mt-2 text-2xl font-semibold">
                  {metrics.lowStockCount ?? 0} / {metrics.outOfStockCount ?? 0}
                </p>
              </div>
            </div>

            <div className="bg-white border border-neutral-200 p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] mb-4">
                Admin Notification Center
              </h2>
              <div className="divide-y divide-neutral-200 max-h-80 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={String(n.id)} className="py-3 flex justify-between text-xs">
                    <div>
                      <p className="font-semibold">{String(n.title)}</p>
                      <p className="text-neutral-600">{String(n.message)}</p>
                    </div>
                    <span className="text-[10px] text-neutral-400">
                      {new Date(String(n.created_at)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {activeTab === "orders" && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search Order ID, Customer, Mobile..."
                className="px-3.5 py-2 text-xs border border-neutral-300 bg-white w-64"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3.5 py-2 text-xs border border-neutral-300 bg-white"
              >
                <option value="ALL">All Statuses</option>
                {ALL_ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadTabData("orders")}
                className="px-4 py-2 bg-black text-white text-xs uppercase tracking-[0.14em]"
              >
                Filter
              </button>
            </div>

            <div className="space-y-4">
              {orders.map((o) => (
                <div
                  key={String(o.id)}
                  className="bg-white border border-neutral-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {String(o.order_code)} · {String(o.customer_name)} (
                        {String(o.customer_mobile)})
                      </p>
                      <p className="text-xs text-neutral-500">
                        Total: {formatINR(Number(o.total_amount))} · Stock Deducted:{" "}
                        {o.stock_deducted ? "YES" : "NO"} ·{" "}
                        {String(o.delivery_method)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!o.stock_deducted &&
                        o.status === "PENDING WHATSAPP CONFIRMATION" && (
                          <button
                            type="button"
                            onClick={() => handleConfirmOrder(String(o.id))}
                            className="px-3.5 py-2 bg-black text-white text-[11px] font-semibold uppercase tracking-[0.14em]"
                          >
                            Confirm Order &amp; Deduct Stock
                          </button>
                        )}
                      <select
                        value={String(o.status)}
                        onChange={(e) =>
                          handleStatusChange(String(o.id), e.target.value)
                        }
                        className="px-2.5 py-2 text-xs border border-neutral-300 bg-white"
                      >
                        {ALL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppCustomer(String(o.id))}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-black text-xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CANCELLATIONS */}
        {activeTab === "cancellations" && (
          <div className="space-y-4">
            {cancellations.map((c) => (
              <div
                key={String(c.id)}
                className="bg-white border border-neutral-200 p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {String(c.order_code)} · {String(c.customer_name)}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    Reason: {String(c.reason)} · Status: {String(c.status)}
                  </p>
                </div>
                {c.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCancellationDecision(String(c.id), "approve")
                      }
                      className="px-4 py-2 bg-black text-white text-xs uppercase tracking-[0.14em]"
                    >
                      Approve &amp; Restore Stock
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCancellationDecision(String(c.id), "reject")
                      }
                      className="px-4 py-2 border border-neutral-300 text-xs uppercase tracking-[0.14em]"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* PRODUCTS */}
        {activeTab === "products" && (
          <div className="space-y-6">
            {/* Bulk Excel Upload & Template */}
            <div className="bg-white border border-neutral-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
                  Bulk Product Upload (Excel / CSV)
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Download the Excel template, add your products &amp; variants (same SKU rows group into one product), and upload `.xlsx`, `.xls`, or `.csv`.
                </p>
                {bulkResult && (
                  <p className="mt-2 text-xs font-medium text-black">{bulkResult}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="/api/admin/products/bulk"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-black text-xs font-medium uppercase tracking-[0.14em] hover:bg-neutral-100"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Excel Template</span>
                </a>
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-black text-white text-xs font-medium uppercase tracking-[0.14em] hover:bg-neutral-800">
                  <span>{bulkUploading ? "Uploading..." : "Upload Excel File"}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={bulkUploading}
                    onChange={handleBulkUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleCreateProduct}
              className="lg:col-span-5 bg-white border border-neutral-200 p-6 space-y-3 h-fit"
            >
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
                Add New Product
              </h2>
              <input
                type="text"
                required
                placeholder="Product Name *"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300"
              />
              <input
                type="text"
                required
                placeholder="SKU (e.g. VTX001) *"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300"
              />
              <select
                value={newProd.category_id}
                onChange={(e) =>
                  setNewProd({ ...newProd, category_id: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 bg-white"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={String(cat.id)} value={String(cat.id)}>
                    {String(cat.name)}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Original Price (₹)"
                  value={newProd.original_price}
                  onChange={(e) =>
                    setNewProd({ ...newProd, original_price: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
                <input
                  type="number"
                  required
                  placeholder="Discounted Price (₹)"
                  value={newProd.discounted_price}
                  onChange={(e) =>
                    setNewProd({ ...newProd, discounted_price: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
              </div>
              <input
                type="url"
                placeholder="Primary Image URL"
                value={newProd.image_url}
                onChange={(e) =>
                  setNewProd({ ...newProd, image_url: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300"
              />
              <textarea
                rows={2}
                placeholder="Product Description"
                value={newProd.description}
                onChange={(e) =>
                  setNewProd({ ...newProd, description: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Colour"
                  value={newProd.color_name}
                  onChange={(e) =>
                    setNewProd({ ...newProd, color_name: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
                <input
                  type="text"
                  placeholder="Size (M)"
                  value={newProd.size}
                  onChange={(e) => setNewProd({ ...newProd, size: e.target.value })}
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
                <input
                  type="number"
                  placeholder="Stock"
                  value={newProd.stock_quantity}
                  onChange={(e) =>
                    setNewProd({ ...newProd, stock_quantity: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
              </div>
              <div className="flex gap-4 text-xs pt-1">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={newProd.is_new_arrival}
                    onChange={(e) =>
                      setNewProd({ ...newProd, is_new_arrival: e.target.checked })
                    }
                  />
                  New
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={newProd.is_best_seller}
                    onChange={(e) =>
                      setNewProd({ ...newProd, is_best_seller: e.target.checked })
                    }
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={newProd.is_featured}
                    onChange={(e) =>
                      setNewProd({ ...newProd, is_featured: e.target.checked })
                    }
                  />
                  Featured
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
              >
                Create Product
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {editingProduct && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/products", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(editingProduct),
                    });
                    if (res.ok) {
                      setEditingProduct(null);
                      loadTabData("products");
                    } else {
                      const d = await res.json();
                      alert(d.error || "Update failed");
                    }
                  }}
                  className="bg-neutral-100 border border-black p-4 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase tracking-[0.14em]">
                      Editing: {String(editingProduct.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="underline"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={String(editingProduct.name ?? "")}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      placeholder="Product Name"
                      className="px-3 py-2 border border-neutral-300 bg-white"
                    />
                    <input
                      type="url"
                      value={String(editingProduct.image_url ?? "")}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, image_url: e.target.value })
                      }
                      placeholder="Image URL"
                      className="px-3 py-2 border border-neutral-300 bg-white"
                    />
                    <input
                      type="number"
                      required
                      value={String(editingProduct.original_price ?? 0)}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          original_price: Number(e.target.value),
                        })
                      }
                      placeholder="Original Price"
                      className="px-3 py-2 border border-neutral-300 bg-white"
                    />
                    <input
                      type="number"
                      required
                      value={String(editingProduct.discounted_price ?? 0)}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          discounted_price: Number(e.target.value),
                        })
                      }
                      placeholder="Discounted Price"
                      className="px-3 py-2 border border-neutral-300 bg-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.is_new_arrival)}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            is_new_arrival: e.target.checked,
                          })
                        }
                      />
                      New Arrival
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.is_best_seller)}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            is_best_seller: e.target.checked,
                          })
                        }
                      />
                      Best Seller
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.is_featured)}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            is_featured: e.target.checked,
                          })
                        }
                      />
                      Featured
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={editingProduct.is_available !== false}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            is_available: e.target.checked,
                          })
                        }
                      />
                      Available
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-black text-white uppercase tracking-[0.14em]"
                  >
                    Save Product Changes
                  </button>
                </form>
              )}

              {products.map((p) => (
                <div
                  key={String(p.id)}
                  className="bg-white border border-neutral-200 p-4 flex items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-sm">{String(p.name)}</p>
                    <p className="text-neutral-500">
                      SKU: {String(p.sku)} · {formatINR(Number(p.discounted_price))} ·{" "}
                      {Array.isArray(p.variants) ? p.variants.length : 0} variant(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(p)}
                      className="px-3 py-1.5 border border-black text-[11px] uppercase tracking-[0.12em] hover:bg-black hover:text-white transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/products", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: p.id }),
                        });
                        loadTabData("products");
                      }}
                      className="p-2 text-neutral-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        )}

        {/* CATEGORIES */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <form onSubmit={handleCreateCategory} className="flex gap-3 max-w-md">
              <input
                type="text"
                required
                placeholder="New Category Name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 px-3 py-2 text-xs border border-neutral-300 bg-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs uppercase tracking-[0.14em]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {categories.map((c) => (
                <div
                  key={String(c.id)}
                  className="bg-white border border-neutral-200 p-4 flex items-center justify-between text-xs"
                >
                  <span className="font-medium">{String(c.name)}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(String(c.id))}
                    className="text-neutral-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUPONS */}
        {activeTab === "coupons" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCoupon}
              className="bg-white border border-neutral-200 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                type="text"
                required
                placeholder="CODE (e.g. VOTEX10)"
                value={newCoupon.code}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, code: e.target.value })
                }
                className="px-3 py-2 text-xs border border-neutral-300 uppercase"
              />
              <select
                value={newCoupon.discount_type}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discount_type: e.target.value })
                }
                className="px-3 py-2 text-xs border border-neutral-300 bg-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Value"
                value={newCoupon.discount_value}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discount_value: e.target.value })
                }
                className="px-3 py-2 text-xs border border-neutral-300"
              />
              <input
                type="number"
                placeholder="Min Order (₹)"
                value={newCoupon.min_order_amount}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, min_order_amount: e.target.value })
                }
                className="px-3 py-2 text-xs border border-neutral-300"
              />
              <button
                type="submit"
                className="py-2 bg-black text-white text-xs uppercase tracking-[0.14em]"
              >
                Create Coupon
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((cp) => (
                <div
                  key={String(cp.id)}
                  className="bg-white border border-neutral-200 p-4 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold">{String(cp.code)}</span> ·{" "}
                    {String(cp.discount_type)} ({String(cp.discount_value)}) · Used{" "}
                    {String(cp.used_count ?? 0)}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/coupons", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: cp.id }),
                      });
                      loadTabData("coupons");
                    }}
                    className="text-neutral-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS */}
        {activeTab === "reviews" && (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div
                key={String(r.id)}
                className="bg-white border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-semibold">
                    {String(r.customer_name)} · {String(r.rating)}★
                  </p>
                  <p className="text-neutral-600 mt-1">{String(r.comment)}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/reviews", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          id: r.id,
                          is_approved: !r.is_approved,
                        }),
                      });
                      loadTabData("reviews");
                    }}
                    className="px-3 py-1.5 bg-black text-white uppercase tracking-[0.12em]"
                  >
                    {r.is_approved ? "Hide" : "Approve"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-neutral-200 p-6 max-w-2xl space-y-4 text-xs"
          >
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
              Website &amp; Delivery Settings
            </h2>
            <input
              type="text"
              placeholder="WhatsApp Business Number (e.g. 919876543210)"
              value={String(settingsForm.whatsapp_number ?? "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })
              }
              className="w-full px-3 py-2.5 border border-neutral-300"
            />
            <input
              type="text"
              placeholder="Store Address"
              value={String(settingsForm.store_address ?? "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, store_address: e.target.value })
              }
              className="w-full px-3 py-2.5 border border-neutral-300"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Fixed Delivery Charge (₹)"
                value={String(settingsForm.fixed_delivery_charge ?? 60)}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    fixed_delivery_charge: Number(e.target.value),
                  })
                }
                className="px-3 py-2.5 border border-neutral-300"
              />
              <input
                type="number"
                placeholder="Free Delivery Threshold (₹)"
                value={String(settingsForm.free_delivery_threshold ?? 1999)}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    free_delivery_threshold: Number(e.target.value),
                  })
                }
                className="px-3 py-2.5 border border-neutral-300"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Save Settings
            </button>
          </form>
        )}

        {/* SUB-ADMINS */}
        {activeTab === "subadmins" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateSubAdmin}
              className="bg-white border border-neutral-200 p-6 space-y-4 max-w-2xl"
            >
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
                Create Sub-Admin
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Username"
                  value={newSub.username}
                  onChange={(e) =>
                    setNewSub({ ...newSub, username: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={newSub.fullName}
                  onChange={(e) =>
                    setNewSub({ ...newSub, fullName: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={newSub.password}
                  onChange={(e) =>
                    setNewSub({ ...newSub, password: e.target.value })
                  }
                  className="px-3 py-2 text-xs border border-neutral-300"
                />
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                {PERMISSION_KEYS.map((pk) => (
                  <label key={pk} className="flex items-center gap-1.5 capitalize">
                    <input
                      type="checkbox"
                      checked={newSub.permissions.includes(pk)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...newSub.permissions, pk]
                          : newSub.permissions.filter((x) => x !== pk);
                        setNewSub({ ...newSub, permissions: next });
                      }}
                    />
                    {pk}
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-black text-white text-xs uppercase tracking-[0.16em]"
              >
                Create Sub-Admin
              </button>
            </form>

            <div className="space-y-2">
              {subAdmins.map((sa) => (
                <div
                  key={String(sa.id)}
                  className="bg-white border border-neutral-200 p-4 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {String(sa.full_name)} (@{String(sa.username)}){" "}
                      {sa.is_main_admin ? "· MAIN ADMIN" : ""}
                    </p>
                    <p className="text-neutral-500">
                      Permissions:{" "}
                      {Array.isArray(sa.permissions)
                        ? sa.permissions.join(", ")
                        : "All"}
                    </p>
                  </div>
                  {!sa.is_main_admin && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/subadmins", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: sa.id }),
                        });
                        loadTabData("subadmins");
                      }}
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BACKUPS & REPORTS */}
        {activeTab === "backups" && (
          <div className="bg-white border border-neutral-200 p-6 space-y-4 max-w-xl">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
              Database Backup &amp; Excel/CSV Exports
            </h2>
            <div className="flex flex-col gap-3">
              <a
                href="/api/admin/backup?type=full"
                className="inline-flex items-center gap-2 px-4 py-3 bg-black text-white text-xs uppercase tracking-[0.16em]"
              >
                <Download className="w-4 h-4" />
                <span>Download Full Database Backup (JSON)</span>
              </a>
              <a
                href="/api/admin/backup?type=orders_csv"
                className="inline-flex items-center gap-2 px-4 py-3 border border-black text-xs uppercase tracking-[0.16em]"
              >
                <Download className="w-4 h-4" />
                <span>Export Orders Report (CSV / Excel)</span>
              </a>
              <a
                href="/api/admin/backup?type=stock_csv"
                className="inline-flex items-center gap-2 px-4 py-3 border border-black text-xs uppercase tracking-[0.16em]"
              >
                <Download className="w-4 h-4" />
                <span>Export Variant Stock Report (CSV / Excel)</span>
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
