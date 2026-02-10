'use client';

import { FormEvent, useState } from "react";
import { hasSupabase, supabase } from "@/lib/supabaseClient";

interface TrackingResult {
  order_code: string;
  status: string;
  item_summary: string;
  quote_total: number | null;
  notes: string;
  created_at: string;
  customer_name: string;
}

export default function TrackPage() {
  const [orderCode, setOrderCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackingResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!hasSupabase || !supabase) {
      setError("Tracking is not available yet. Please try again later.");
      return;
    }

    const trimmed = orderCode.trim().toUpperCase();
    if (!trimmed) {
      setError("Please enter your SureDelivery Order ID.");
      return;
    }

    try {
      setIsLoading(true);
      const { data, error: rpcError } = await supabase.rpc("track_order", {
        p_order_code: trimmed,
      });

      if (rpcError) {
        // eslint-disable-next-line no-console
        console.error(rpcError);
        setError("Unable to track right now. Please try again later.");
        return;
      }

      if (!data || data.length === 0) {
        setError("Order not found.");
        return;
      }

      setResult(data[0] as TrackingResult);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      setError("Unable to track right now. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-primary md:text-3xl">
          Track your SureDelivery order
        </h1>
        <p className="max-w-lg text-sm text-slate-700">
          Enter the Order ID you received via WhatsApp/SMS (for example{" "}
          <span className="font-mono font-semibold">SD-ABC234</span>) to see the
          latest status and any notes from our team.
        </p>

        {!hasSupabase && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            <p className="font-semibold">Tracking is not configured yet.</p>
            <p className="mt-1">
              Please try again later once the app is fully set up.
            </p>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-2 flex flex-col gap-3 text-xs md:flex-row"
        >
          <div className="flex-1">
            <label
              htmlFor="orderCode"
              className="mb-1 block text-[11px] font-medium text-slate-700"
            >
              Order ID
            </label>
            <input
              id="orderCode"
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-background px-3 py-2 text-xs shadow-inner focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="SD-XXXXXX"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={isLoading || !hasSupabase}
              className="inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-500/40 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-75 md:ml-2 md:w-auto"
            >
              {isLoading ? "Checking..." : "Track order"}
            </button>
          </div>
        </form>

        {error && (
          <p className="text-[11px] font-medium text-red-600">{error}</p>
        )}
      </section>

      <section className="rounded-2xl bg-surface p-5 shadow-md shadow-slate-200">
        <h2 className="text-base font-semibold text-primary">
          Tracking details
        </h2>
        {!result && !error && (
          <p className="mt-2 text-xs text-slate-600">
            We&apos;ll show your order status, summary, and any rider/ops notes
            here once you enter a valid Order ID.
          </p>
        )}

        {result && (
          <div className="mt-3 space-y-3 text-xs text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Order ID
                </p>
                <p className="font-mono text-sm font-semibold text-primary">
                  {result.order_code}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-secondary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-secondary">
                {result.status.replace("_", " ")}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Customer
              </p>
              <p>{result.customer_name}</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Item summary
              </p>
              <p>{result.item_summary}</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Quote (estimated)
              </p>
              <p className="font-mono">
                {result.quote_total && result.quote_total > 0
                  ? `KES ${result.quote_total.toLocaleString()}`
                  : "Pending quote"}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Notes from SureDelivery
              </p>
              <p>{result.notes || "No additional notes yet."}</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Created at
              </p>
              <p>
                {new Date(result.created_at).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

