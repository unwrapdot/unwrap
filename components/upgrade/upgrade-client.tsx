"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { ArrowLeft, Check, Clock, Crown } from "lucide-react";

import type { PremiumPlan } from "@/lib/premium";
import PurchaseConfirmation, { type Receipt } from "./purchase-confirmation";

// Edit this list to match what Premium really includes.
const PERKS = [
  "Unlock premium pages in every experience",
  "Keep your links live longer",
  "Priority access to new experience types",
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** POST JSON and read the answer safely, even if the server sends an empty or non-JSON body. */
async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data: Record<string, any> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    // not JSON (for example an HTML error page)
  }
  return { res, data, text };
}

const perMonth = (p: PremiumPlan) =>
  ((Number(p.price) / p.days) * 30).toFixed(2);

export default function UpgradeClient({
  plans,
  isPro,
  planUntil,
}: {
  plans: PremiumPlan[];
  isPro: boolean;
  planUntil: string | null;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(
    plans.find((p) => p.badge === "Best value")?.id ?? plans[0].id,
  );
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  // The plan being paid for, captured when the order is created (so the receipt is always right)
  const purchasedRef = useRef<PremiumPlan | null>(null);
  // PayPal took the money but is holding it for review: nothing is granted until it clears
  const [pending, setPending] = useState<{ orderID: string; planUntilAtStart: string | null } | null>(null);
  // Only draw the PayPal buttons in the browser, never while the server prepares the page
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const selected = plans.find((p) => p.id === selectedId) ?? plans[0];

  // The webhook turns Premium on when PayPal clears the payment: notice that here
  const activated = pending !== null && isPro && planUntil !== pending.planUntilAtStart;

  // While waiting, quietly re-check every 15 seconds
  useEffect(() => {
    if (!pending || activated) return;
    const timer = setInterval(() => router.refresh(), 15000);
    return () => clearInterval(timer);
  }, [pending, activated, router]);

  return (
    <main className="min-h-screen bg-[#FCFBF9] text-[#292724]">
      <header className="border-b border-[#EFEEEB]">
        <div className="mx-auto flex h-[68px] max-w-[760px] items-center justify-between px-5 md:px-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#77736F] transition hover:text-[#292724]"
          >
            <ArrowLeft size={15} /> Back to dashboard
          </Link>
          <span className="text-[22px] font-black tracking-[-1.5px]">
            unwrap<span className="text-[#D99DA0]">.</span>
          </span>
        </div>
      </header>

      {receipt ? (
        <div className="mx-auto max-w-[760px] px-5 pb-24 pt-12 md:px-8">
          <PurchaseConfirmation receipt={receipt} perks={PERKS} />
        </div>
      ) : (
      <div className="mx-auto max-w-[760px] px-5 pb-24 pt-12 md:px-8">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9EEEE] px-3 py-1.5 text-[10px] font-bold tracking-[1.5px] text-[#B47B80]">
            <Crown size={12} /> PREMIUM
          </span>
          <h1 className="mt-4 text-[32px] font-semibold tracking-[-1.5px] md:text-[40px]">
            Choose your plan
          </h1>
          <p className="mt-2 text-[14px] text-[#89837D]">
            One-time payments. No auto-renewal, cancel nothing.
          </p>
        </div>

        {isPro && planUntil && (
          <p className="mx-auto mb-6 max-w-[480px] rounded-xl bg-[#F9EEEE] px-4 py-3 text-center text-[12px] text-[#6B5755]">
            You&apos;re Premium until {formatDate(planUntil)}. Buying a plan adds time on top.
          </p>
        )}

        {/* PLAN CARDS */}
        <div role="radiogroup" aria-label="Premium plans" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {plans.map((p) => {
            const active = p.id === selectedId;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setSelectedId(p.id);
                  setError(null);
                }}
                className={`relative rounded-[20px] border p-5 text-left transition ${
                  active
                    ? "border-[#B87F83] bg-[#F9EEEE] shadow-[0_10px_30px_rgba(170,120,120,0.14)]"
                    : "border-[#EFEEEA] bg-white hover:border-[#DDD8D1]"
                }`}
              >
                {p.badge && (
                  <span className="absolute -top-2.5 left-5 rounded-full bg-[#292724] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
                    {p.badge}
                  </span>
                )}

                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold">{p.name}</p>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      active ? "border-[#B87F83] bg-[#B87F83] text-white" : "border-[#DDD8D1]"
                    }`}
                  >
                    {active && <Check size={12} strokeWidth={3} />}
                  </span>
                </div>

                <p className="mt-3 text-[30px] font-semibold tracking-[-1px]">${p.price}</p>
                <p className="text-[11px] text-[#9B958E]">
                  {p.days === 30 ? "for 30 days" : `for ${p.days} days`}
                </p>

                {p.credits > 0 ? (
                  <p className="mt-2 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#B47B80]">
                    + {p.credits} credits
                  </p>
                ) : (
                  <p className="mt-2 text-[11px] text-[#B1AAA2]">No bonus credits</p>
                )}

                {p.days > 30 && (
                  <p className="mt-2 text-[11px] font-semibold text-[#5E8068]">
                    Only ${perMonth(p)}/month
                  </p>
                )}

                <p className="mt-3 text-[12px] leading-5 text-[#8A847D]">{p.blurb}</p>
              </button>
            );
          })}
        </div>

        {/* PERKS + CHECKOUT */}
        <div className="mx-auto mt-8 max-w-[480px] rounded-[22px] border border-[#F0E4E1] bg-white p-6 md:p-7">
          <p className="mb-4 text-[12px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">
            Every plan includes
          </p>
          <ul className="space-y-3">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-3 text-[13px] text-[#6B5755]">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F9EEEE] text-[#B87F83]">
                  <Check size={12} strokeWidth={3} />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <div className="mt-7">
            <p className="mb-3 text-[13px] text-[#6B5755]">
              You&apos;re buying: <strong>{selected.name}</strong> · ${selected.price}
              <span className="block text-[12px] text-[#9B958E]">
                {selected.credits > 0
                  ? `Includes ${selected.days} days of Premium + ${selected.credits} credits that never expire.`
                  : `Includes ${selected.days} days of Premium.`}
              </span>
            </p>

            {pending ? (
              <PendingNotice
                orderID={pending.orderID}
                activated={activated}
                onCheck={() => router.refresh()}
              />
            ) : !mounted ? (
              <div className="h-[120px] animate-pulse rounded-xl bg-[#F4F0EB]" />
            ) : (
              <PayPalScriptProvider
                options={{
                  clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!,
                  currency: "USD",
                  intent: "capture",
                }}
              >
                <PayPalButtons
                  // re-draw the buttons whenever a different plan is picked
                  forceReRender={[selected.id]}
                  style={{ layout: "vertical", shape: "pill", label: "pay" }}
                  createOrder={async () => {
                    setError(null);
                    purchasedRef.current = selected;
                    const { res, data, text } = await postJson("/api/paypal/create-order", {
                      planId: selected.id,
                    });
                    if (!res.ok || !data.id) {
                      throw new Error(
                        data.error ??
                          `create-order answered ${res.status}: ${text.slice(0, 100) || "(empty reply)"}`,
                      );
                    }
                    return data.id as string;
                  }}
                  onApprove={async (data) => {
                    const { res, data: result, text } = await postJson(
                      "/api/paypal/capture-order",
                      { orderID: data.orderID },
                    );
                    if (result.pending) {
                      setPending({ orderID: data.orderID, planUntilAtStart: planUntil });
                      return;
                    }
                    if (result.ok) {
                      const bought = purchasedRef.current ?? selected;
                      setReceipt({
                        orderID: data.orderID,
                        planName: bought.name,
                        price: bought.price,
                        days: bought.days,
                        credits: bought.credits,
                        planUntil: typeof result.planUntil === "string" ? result.planUntil : null,
                        paidAt: new Date().toISOString(),
                      });
                      router.refresh(); // update Premium status across the site; the receipt stays put
                    } else {
                      setError(
                        result.error ??
                          `capture-order answered ${res.status}: ${text.slice(0, 100) || "(empty reply)"}. If you were charged, contact support.`,
                      );
                    }
                  }}
                  onError={(err) => {
                    console.error("PayPal error:", err);
                    const reason = err instanceof Error ? err.message : String(err);
                    setError(`Payment error: ${reason}`);
                  }}
                  onCancel={() => setError(null)}
                />
              </PayPalScriptProvider>
            )}

            {error && (
              <p role="alert" className="mt-3 text-[12px] text-red-500">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
      )}
    </main>
  );
}

function PendingNotice({
  orderID,
  activated,
  onCheck,
}: {
  orderID: string;
  activated: boolean;
  onCheck: () => void;
}) {
  if (activated) {
    return (
      <div role="status" className="rounded-xl bg-[#F4F9F5] px-4 py-5 text-center">
        <p className="text-[15px] font-semibold text-[#5E8068]">PayPal cleared your payment. Premium is on!</p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block rounded-full bg-[#292724] px-6 py-3 text-[13px] font-semibold text-white"
        >
          Create a gift
        </Link>
      </div>
    );
  }
  return (
    <div role="status" className="rounded-xl bg-[#FBF0D9] px-4 py-5 text-[#6B4F10]">
      <p className="flex items-center justify-center gap-2 text-[15px] font-semibold">
        <Clock size={16} /> Payment received, waiting for PayPal
      </p>
      <p className="mt-2 text-center text-[12px] leading-5">
        PayPal is reviewing this payment before releasing it. You don&apos;t need to pay again.
        Premium turns on automatically as soon as PayPal clears it, and this page checks for you.
      </p>
      <p className="mt-3 text-center font-mono text-[11px]">Order {orderID}</p>
      <div className="mt-4 flex justify-center gap-2">
        <button
          type="button"
          onClick={onCheck}
          className="rounded-full border border-[#E3CFA0] bg-white px-5 py-2 text-[12px] font-semibold"
        >
          Check now
        </button>
        <Link href="/dashboard" className="rounded-full px-5 py-2 text-[12px] font-semibold underline">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}