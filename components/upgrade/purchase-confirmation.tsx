"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Crown, Printer, Sparkles } from "lucide-react";

export type Receipt = {
  orderID: string;
  planName: string;
  price: string;
  days: number;
  credits: number;
  planUntil: string | null; // ISO date from the server, when Premium ends
  paidAt: string; // ISO date
};

const dateOnly = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Shown after a successful payment. It stays until the customer chooses where to go next. */
export default function PurchaseConfirmation({ receipt, perks }: { receipt: Receipt; perks: string[] }) {
  const reduce = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  // Bring the confirmation into view and tell screen readers about it
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, []);

  async function copyOrder() {
    try {
      await navigator.clipboard.writeText(receipt.orderID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: the order number is still visible to copy by hand
    }
  }

  const rows: [string, string][] = [
    ["Plan", receipt.planName],
    ["Amount paid", `$${receipt.price} USD`],
    ["Premium time added", `${receipt.days} days`],
    ...(receipt.credits > 0 ? [["Credits added", `${receipt.credits} (never expire)`] as [string, string]] : []),
    ...(receipt.planUntil ? [["Premium until", dateOnly(receipt.planUntil)] as [string, string]] : []),
    ["Paid on", dateOnly(receipt.paidAt)],
  ];

  return (
    <section aria-labelledby="confirm-title" className="mx-auto max-w-[520px] text-center">
      {/* animated check */}
      <motion.div
        initial={reduce ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full bg-[#E4F3E8] print:hidden"
      >
        <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#5E8068] text-white">
          <Check size={30} strokeWidth={3} />
        </span>
      </motion.div>

      <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#F9EEEE] px-3 py-1.5 text-[10px] font-bold tracking-[1.5px] text-[#B47B80]">
        <Crown size={12} /> PREMIUM ACTIVE
      </span>

      <h1
        id="confirm-title"
        ref={heading}
        tabIndex={-1}
        className="mt-3 text-[34px] font-semibold tracking-[-1.5px] outline-none md:text-[40px]"
      >
        You&apos;re Premium!
      </h1>
      <p role="status" className="mt-2 text-[14px] text-[#89837D]">
        Payment received. Your Premium is already on, so you can use it right away.
      </p>

      {/* receipt */}
      <div className="mt-8 rounded-[22px] border border-[#F0E4E1] bg-white p-6 text-left md:p-7">
        <p className="mb-4 text-[12px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">Receipt</p>
        <dl className="space-y-3 text-[13px]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-[#89837D]">{label}</dt>
              <dd className="text-right font-semibold text-[#292724]">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-[#FBF7F4] px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-[#AAA39B]">Order number</p>
            <p className="truncate font-mono text-[12px] text-[#4B4742]">{receipt.orderID}</p>
          </div>
          <button
            type="button"
            onClick={copyOrder}
            aria-label="Copy order number"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E4E1DC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#4B4742] transition hover:border-[#B87F83] print:hidden"
          >
            {copied ? <Check size={13} strokeWidth={3} /> : <Copy size={13} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-[#9B958E]">
          Keep this order number. If you ever need help with this payment, it&apos;s the fastest way to find it.
        </p>
      </div>

      {/* what you unlocked */}
      <div className="mt-4 rounded-[22px] border border-[#F0E4E1] bg-white p-6 text-left md:p-7 print:hidden">
        <p className="mb-4 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">
          <Sparkles size={13} /> What you unlocked
        </p>
        <ul className="space-y-3">
          {perks.map((perk) => (
            <li key={perk} className="flex items-start gap-3 text-[13px] text-[#6B5755]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F9EEEE] text-[#B87F83]">
                <Check size={12} strokeWidth={3} />
              </span>
              {perk}
            </li>
          ))}
        </ul>
      </div>

      {/* next steps */}
      <div className="mt-6 flex flex-col gap-3 print:hidden sm:flex-row">
        <Link
          href="/dashboard"
          className="flex-1 rounded-full bg-[#292724] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#46423d]"
        >
          Create a gift
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#E4E1DC] bg-white px-6 py-3.5 text-[14px] font-semibold text-[#4B4742] transition hover:border-[#B87F83]"
        >
          <Printer size={15} /> Save or print receipt
        </button>
      </div>
    </section>
  );
}