'use client';

import { FormEvent, useState } from "react";
import { hasSupabase, supabase } from "@/lib/supabaseClient";

type OrderStatus = "pending" | "quoted" | "in_transit" | "delivered" | "cancelled";

interface CreateOrderPayload {
  customer_name: string;
  phone: string;
  email?: string;
  pickup_address: string;
  dropoff_address: string;
  item_description: string;
  delivery_instructions?: string;
}

interface CreatedOrderResponse {
  order_code: string;
  status: OrderStatus;
}

export default function Home() {
  const [form, setForm] = useState<CreateOrderPayload>({
    customer_name: "",
    phone: "",
    email: "",
    pickup_address: "",
    dropoff_address: "",
    item_description: "",
    delivery_instructions: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<CreatedOrderResponse | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!hasSupabase || !supabase) {
      setError("Service not configured yet. Please try again later.");
      return;
    }

    if (!form.customer_name || !form.phone || !form.pickup_address || !form.dropoff_address || !form.item_description) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: CreateOrderPayload = {
        customer_name: form.customer_name.trim(),
        phone: form.phone.trim(),
        email: form.email?.trim() || undefined,
        pickup_address: form.pickup_address.trim(),
        dropoff_address: form.dropoff_address.trim(),
        item_description: form.item_description.trim(),
        delivery_instructions: form.delivery_instructions?.trim() || undefined,
      };

      const { data, error: insertError } = await supabase
        .from("orders")
        .insert(payload)
        .select("order_code, status")
        .single();

      if (insertError) {
        // eslint-disable-next-line no-console
        console.error(insertError);
        setError("We couldn't place your order right now. Please try again.");
        return;
      }

      if (data) {
        setSuccess({
          order_code: data.order_code,
          status: data.status as OrderStatus,
        });
        setForm({
          customer_name: "",
          phone: "",
          email: "",
          pickup_address: "",
          dropoff_address: "",
          item_description: "",
          delivery_instructions: "",
        });
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className="space-y-6">
        <span className="inline-flex items-center rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-secondary">
          SureDelivery • Nairobi & beyond
        </span>
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-primary md:text-4xl">
          Fast, reliable delivery for your packages and errands.
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-slate-700">
          Book a trusted rider in seconds. We&apos;ll pick up, deliver, and keep
          you updated every step of the way with a unique SureDelivery Order ID.
        </p>
        <div className="grid gap-4 text-xs text-slate-700 md:grid-cols-3">
          <div className="rounded-xl bg-surface p-4 shadow-sm shadow-slate-200">
            <p className="font-semibold text-primary">Same‑day delivery</p>
            <p className="mt-1 text-slate-600">
              Ideal for documents, parcels, shopping, and errands.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4 shadow-sm shadow-slate-200">
            <p className="font-semibold text-primary">Real‑time updates</p>
            <p className="mt-1 text-slate-600">
              Track your order online using your Order ID.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-4 shadow-sm shadow-slate-200">
            <p className="font-semibold text-primary">WhatsApp support</p>
            <p className="mt-1 text-slate-600">
              Talk to a human when you need help, not a bot.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-5 shadow-md shadow-slate-200">
        <h2 className="text-base font-semibold text-primary">
          Book a delivery
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Share a few details and we&apos;ll send you a quote and Order ID.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="customer_name"
                className="block text-[11px] font-medium text-slate-700"
              >
                Your name *
              </label>
              <input
                id="customer_name"
                name="customer_name"
                type="text"
                required
                value={form.customer_name}
                onChange={handleChange}
                className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Jane Doe"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="phone"
                className="block text-[11px] font-medium text-slate-700"
              >
                Phone number (WhatsApp) *
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                value={form.phone}
                onChange={handleChange}
                className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="+2547..."
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="email"
              className="block text-[11px] font-medium text-slate-700"
            >
              Email (optional)
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="you@example.com"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="pickup_address"
                className="block text-[11px] font-medium text-slate-700"
              >
                Pickup location *
              </label>
              <input
                id="pickup_address"
                name="pickup_address"
                type="text"
                required
                value={form.pickup_address}
                onChange={handleChange}
                className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Estate, building, floor..."
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="dropoff_address"
                className="block text-[11px] font-medium text-slate-700"
              >
                Drop‑off location *
              </label>
              <input
                id="dropoff_address"
                name="dropoff_address"
                type="text"
                required
                value={form.dropoff_address}
                onChange={handleChange}
                className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Estate, building, floor..."
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="item_description"
              className="block text-[11px] font-medium text-slate-700"
            >
              What are we delivering? *
            </label>
            <textarea
              id="item_description"
              name="item_description"
              required
              value={form.item_description}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="e.g. Small parcel, fragile items, documents..."
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="delivery_instructions"
              className="block text-[11px] font-medium text-slate-700"
            >
              Delivery notes (optional)
            </label>
            <textarea
              id="delivery_instructions"
              name="delivery_instructions"
              value={form.delivery_instructions}
              onChange={handleChange}
              rows={2}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Preferred time, gate directions, contact person..."
            />
          </div>

          {!hasSupabase && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <p className="font-semibold">Service not configured yet.</p>
              <p className="mt-1">
                Please try again later. Delivery booking will be available once
                the app is fully set up.
              </p>
            </div>
          )}

          {error && (
            <p className="text-[11px] font-medium text-red-600">{error}</p>
          )}

          {success && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
              <p className="font-semibold">Order received 🎉</p>
              <p className="mt-1">
                Your SureDelivery Order ID is{" "}
                <span className="font-mono font-semibold">
                  {success.order_code}
                </span>
                . We&apos;ll share a quote and updates via WhatsApp/SMS.
              </p>
              <p className="mt-1">
                You can track this order anytime on the{" "}
                <a
                  href="/track"
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  tracking page
                </a>
                .
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !hasSupabase}
            className="mt-1 inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-500/40 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-75"
          >
            {isSubmitting ? "Submitting..." : "Request quote & rider"}
          </button>

          <p className="text-[10px] text-slate-500">
            By placing an order you agree to our{" "}
            <a
              href="/terms"
              className="font-medium text-primary underline underline-offset-2"
            >
              terms & refund policy
            </a>
            .
          </p>
        </form>
      </section>
    </div>
  );
}

