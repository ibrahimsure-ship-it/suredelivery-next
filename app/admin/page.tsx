'use client';

import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { hasSupabase, supabase } from "@/lib/supabaseClient";

type OrderStatus = "pending" | "quoted" | "in_transit" | "delivered" | "cancelled";

interface Order {
  id: string;
  created_at: string;
  updated_at: string;
  order_code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  pickup_address: string;
  dropoff_address: string;
  item_description: string;
  delivery_instructions: string | null;
  status: OrderStatus;
  quote_subtotal: number | null;
  quote_surcharge: number | null;
  quote_discount: number | null;
  quote_total: number | null;
  currency: string;
  notes: string | null;
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [editOrder, setEditOrder] = useState<Partial<Order> | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hasSupabase || !supabase) {
      setAuthLoading(false);
      return;
    }

    const init = async () => {
      if (!supabase) {
        setAuthLoading(false);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setAuthLoading(false);

      if (user) {
        void fetchOrders();
      }
    };

    void init();
  }, []);

  const fetchOrders = async (term?: string) => {
    if (!supabase) return;
    setOrdersLoading(true);
    setOrdersError(null);

    try {
      let query = supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      const trimmed = term?.trim();
      if (trimmed) {
        query = query.or(
          `order_code.ilike.%${trimmed}%,phone.ilike.%${trimmed}%`
        );
      }

      const { data, error } = await query;

      if (error) {
        // eslint-disable-next-line no-console
        console.error(error);
        setOrdersError("Failed to load orders. Check your admin permissions.");
        return;
      }

      setOrders((data ?? []) as Order[]);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setOrdersError("Unexpected error while loading orders.");
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!hasSupabase || !supabase) {
      setAuthError("Admin unavailable until Supabase is configured.");
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        // eslint-disable-next-line no-console
        console.error(error);
        setAuthError(error.message);
        return;
      }

      setUser(data.user);
      setEmail("");
      setPassword("");
      void fetchOrders();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setAuthError("Unexpected error during login.");
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setOrders([]);
    setSelectedOrderId(null);
    setEditOrder(null);
  };

  const handleSelectOrder = (order: Order) => {
    setSelectedOrderId(order.id);
    setEditOrder(order);
    setSaveMessage(null);
  };

  const handleEditChange = (
    field: keyof Order,
    value: string | number | null
  ) => {
    setEditOrder((prev) =>
      prev ? { ...prev, [field]: value ?? null } : prev
    );
  };

  const handleSaveOrder = async () => {
    if (!supabase || !selectedOrderId || !editOrder) return;
    setSaveLoading(true);
    setSaveMessage(null);

    const payload: Partial<Order> = {
      status: editOrder.status,
      quote_subtotal:
        editOrder.quote_subtotal !== undefined
          ? Number(editOrder.quote_subtotal) || 0
          : undefined,
      quote_surcharge:
        editOrder.quote_surcharge !== undefined
          ? Number(editOrder.quote_surcharge) || 0
          : undefined,
      quote_discount:
        editOrder.quote_discount !== undefined
          ? Number(editOrder.quote_discount) || 0
          : undefined,
      quote_total:
        editOrder.quote_total !== undefined
          ? Number(editOrder.quote_total) || 0
          : undefined,
      notes: editOrder.notes ?? null,
    };

    try {
      const { error } = await supabase
        .from("orders")
        .update(payload)
        .eq("id", selectedOrderId);

      if (error) {
        // eslint-disable-next-line no-console
        console.error(error);
        setSaveMessage("Failed to save changes.");
        return;
      }

      setSaveMessage("Changes saved.");
      void fetchOrders(search);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setSaveMessage("Unexpected error while saving.");
    } finally {
      setSaveLoading(false);
    }
  };

  const csvContent = useMemo(() => {
    if (!orders.length) return "";
    const headers = [
      "order_code",
      "status",
      "customer_name",
      "phone",
      "email",
      "pickup_address",
      "dropoff_address",
      "item_description",
      "quote_total",
      "currency",
      "notes",
      "created_at",
    ];

    const rows = orders.map((o) => [
      o.order_code,
      o.status,
      o.customer_name,
      o.phone,
      o.email ?? "",
      o.pickup_address,
      o.dropoff_address,
      o.item_description.replace(/\s+/g, " "),
      o.quote_total ?? "",
      o.currency,
      (o.notes ?? "").replace(/\s+/g, " "),
      o.created_at,
    ]);

    return [headers, ...rows]
      .map((cols) =>
        cols
          .map((c) =>
            typeof c === "string" && c.includes(",")
              ? `"${c.replace(/"/g, '""')}"`
              : c
          )
          .join(",")
      )
      .join("\n");
  }, [orders]);

  const handleExportCsv = () => {
    if (!csvContent) return;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `suredelivery-orders-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const whatsappMessage = useMemo(() => {
    if (!selectedOrder || !editOrder) return "";
    const statusLabel = (editOrder.status ?? selectedOrder.status)
      .replace("_", " ")
      .toUpperCase();
    const total =
      editOrder.quote_total ??
      selectedOrder.quote_total ??
      editOrder.quote_subtotal ??
      selectedOrder.quote_subtotal;

    const amountText =
      typeof total === "number" && total > 0
        ? `Estimated delivery fee: KES ${total.toLocaleString()}.\n`
        : "";

    const notes =
      (editOrder.notes ?? selectedOrder.notes)?.trim() ||
      "We will keep you updated as your delivery progresses.";

    return (
      `Hi ${selectedOrder.customer_name},\n\n` +
      `This is SureDelivery with an update on your order ${selectedOrder.order_code}.\n\n` +
      `Current status: ${statusLabel}.\n` +
      amountText +
      `Item: ${selectedOrder.item_description}.\n\n` +
      `${notes}\n\n` +
      `Thank you for using SureDelivery.`
    );
  }, [selectedOrder, editOrder]);

  const handleCopyWhatsappMessage = async () => {
    if (!whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setSaveMessage("WhatsApp message copied to clipboard.");
    } catch {
      setSaveMessage("Unable to copy message. Please copy it manually.");
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-slate-600">Loading admin dashboard...</p>
      </div>
    );
  }

  if (!hasSupabase || !supabase) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-md">
        <h1 className="text-lg font-semibold text-primary">
          Admin – SureDelivery
        </h1>
        <p className="mt-2 text-sm font-medium text-amber-900">
          Admin unavailable until Supabase is configured.
        </p>
        <p className="mt-1 text-xs text-amber-800">
          Set <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in
          Vercel (or .env.local), then redeploy.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-surface p-6 shadow-md shadow-slate-200">
        <h1 className="text-lg font-semibold text-primary">
          Admin login – SureDelivery
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Only authorised team members should log in here. Customers can track
          orders on the{" "}
          <a
            href="/track"
            className="font-semibold text-primary underline underline-offset-2"
          >
            tracking page
          </a>
          .
        </p>

        <form onSubmit={handleLogin} className="mt-4 space-y-3 text-xs">
          <div className="space-y-1">
            <label
              htmlFor="email"
              className="block text-[11px] font-medium text-slate-700"
            >
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="password"
              className="block text-[11px] font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {authError && (
            <p className="text-[11px] font-medium text-red-600">{authError}</p>
          )}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-500/40 transition hover:bg-emerald-600"
          >
            Log in
          </button>
        </form>

        <p className="mt-3 text-[11px] text-slate-500">
          Admin roles are managed in Supabase. Ensure your user has{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">
            app_metadata.is_admin = true
          </code>{" "}
          to access this dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-lg font-semibold text-primary">
            SureDelivery admin
          </h1>
          <p className="text-xs text-slate-600">
            Manage incoming orders, update statuses, and share WhatsApp
            updates.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-600">{user.email}</span>
          <button
            onClick={handleLogout}
            className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)]">
        <section className="rounded-2xl bg-surface p-4 shadow-md shadow-slate-200">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex-1 space-y-2">
              <div className="space-y-1">
                <label
                  htmlFor="search"
                  className="block text-[11px] font-medium text-slate-700"
                >
                  Search by Order ID or phone
                </label>
                <input
                  id="search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="SD-XXXXXX or +2547..."
                  className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="flex gap-2 text-[11px] text-slate-500">
                <button
                  type="button"
                  onClick={() => fetchOrders(search)}
                  className="inline-flex items-center rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-emerald-500/40 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={ordersLoading}
                >
                  {ordersLoading ? "Loading..." : "Refresh list"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    void fetchOrders();
                  }}
                  className="inline-flex items-center rounded-full border border-slate-300 px-3 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Clear
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!orders.length}
              className="inline-flex items-center rounded-full border border-slate-300 px-3 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Export CSV
            </button>
          </div>

          {ordersError && (
            <p className="mt-2 text-[11px] font-medium text-red-600">
              {ordersError}
            </p>
          )}

          <div className="mt-3 max-h-[420px] overflow-auto rounded-md border border-slate-200">
            <table className="min-w-full border-separate border-spacing-0 text-[11px]">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="sticky top-0 border-b border-slate-200 px-3 py-2 text-left font-semibold">
                    Order
                  </th>
                  <th className="sticky top-0 border-b border-slate-200 px-3 py-2 text-left font-semibold">
                    Customer
                  </th>
                  <th className="sticky top-0 border-b border-slate-200 px-3 py-2 text-left font-semibold">
                    Status
                  </th>
                  <th className="sticky top-0 border-b border-slate-200 px-3 py-2 text-right font-semibold">
                    Total
                  </th>
                  <th className="sticky top-0 border-b border-slate-200 px-3 py-2 text-left font-semibold">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const isSelected = order.id === selectedOrderId;
                  return (
                    <tr
                      key={order.id}
                      className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${
                        isSelected ? "bg-slate-50" : "bg-white"
                      }`}
                      onClick={() => handleSelectOrder(order)}
                    >
                      <td className="px-3 py-2 align-top font-mono text-[11px] text-primary">
                        <div>{order.order_code}</div>
                        <div className="mt-0.5 text-[10px] text-slate-500 line-clamp-1">
                          {order.item_description}
                        </div>
                      </td>
                      <td className="px-3 py-2 align-top">
                        <div className="text-[11px] font-medium">
                          {order.customer_name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {order.phone}
                        </div>
                      </td>
                      <td className="px-3 py-2 align-top">
                        <span className="inline-flex rounded-full bg-secondary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-secondary">
                          {order.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right align-top font-mono text-[11px]">
                        {order.quote_total && order.quote_total > 0
                          ? `KES ${order.quote_total.toLocaleString()}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2 align-top text-[10px] text-slate-500">
                        {new Date(order.created_at).toLocaleString(undefined, {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                    </tr>
                  );
                })}
                {!orders.length && !ordersLoading && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-4 text-center text-[11px] text-slate-500"
                    >
                      No orders yet. New bookings will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-md shadow-slate-200">
          <div>
            <h2 className="text-sm font-semibold text-primary">
              Order details & update
            </h2>
            <p className="mt-1 text-[11px] text-slate-600">
              Select an order from the list to update status, quote fields, and
              internal notes. Use the generated WhatsApp message to update the
              customer.
            </p>
          </div>

          {!selectedOrder || !editOrder ? (
            <p className="text-[11px] text-slate-500">
              No order selected. Click a row in the table to view details.
            </p>
          ) : (
            <>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500">
                      Order ID
                    </p>
                    <p className="font-mono text-xs font-semibold text-primary">
                      {selectedOrder.order_code}
                    </p>
                  </div>
                  <span className="inline-flex rounded-full bg-secondary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-secondary">
                    {editOrder.status ?? selectedOrder.status}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-slate-600">
                  {selectedOrder.customer_name} • {selectedOrder.phone}
                </p>
              </div>

              <div className="grid gap-3 text-[11px] md:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-[10px] font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    value={editOrder.status ?? selectedOrder.status}
                    onChange={(e) =>
                      handleEditChange(
                        "status",
                        e.target.value as OrderStatus
                      )
                    }
                    className="w-full rounded-md border border-slate-200 bg-background px-2 py-1.5 text-[11px] shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="pending">Pending</option>
                    <option value="quoted">Quoted</option>
                    <option value="in_transit">In transit</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-medium text-slate-700">
                    Quote total (KES)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={
                      editOrder.quote_total ??
                      selectedOrder.quote_total ??
                      ""
                    }
                    onChange={(e) =>
                      handleEditChange(
                        "quote_total",
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="w-full rounded-md border border-slate-200 bg-background px-2 py-1.5 text-[11px] shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-medium text-slate-700">
                    Subtotal (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={
                      editOrder.quote_subtotal ??
                      selectedOrder.quote_subtotal ??
                      ""
                    }
                    onChange={(e) =>
                      handleEditChange(
                        "quote_subtotal",
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="w-full rounded-md border border-slate-200 bg-background px-2 py-1.5 text-[11px] shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-medium text-slate-700">
                    Surcharge (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={
                      editOrder.quote_surcharge ??
                      selectedOrder.quote_surcharge ??
                      ""
                    }
                    onChange={(e) =>
                      handleEditChange(
                        "quote_surcharge",
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    className="w-full rounded-md border border-slate-200 bg-background px-2 py-1.5 text-[11px] shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-[10px] font-medium text-slate-700">
                    Internal notes / customer‑visible notes
                  </label>
                  <textarea
                    rows={3}
                    value={editOrder.notes ?? selectedOrder.notes ?? ""}
                    onChange={(e) =>
                      handleEditChange("notes", e.target.value || null)
                    }
                    className="w-full rounded-md border border-slate-200 bg-background px-2 py-1.5 text-[11px] shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Notes for riders & customer updates..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={handleSaveOrder}
                  disabled={saveLoading}
                  className="inline-flex items-center rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-emerald-500/40 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saveLoading ? "Saving..." : "Save changes"}
                </button>
                {saveMessage && (
                  <span className="text-[11px] text-slate-600">
                    {saveMessage}
                  </span>
                )}
              </div>

              <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-700">
                    WhatsApp update message
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyWhatsappMessage}
                    disabled={!whatsappMessage}
                    className="inline-flex items-center rounded-full border border-slate-300 px-2.5 py-1 text-[10px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Copy message
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={5}
                  value={whatsappMessage}
                  className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-mono text-slate-800"
                />
                <p className="text-[10px] text-slate-500">
                  Paste this into WhatsApp (customer chat) to send a clear,
                  consistent update.
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

