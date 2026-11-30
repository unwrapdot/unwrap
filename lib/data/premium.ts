import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Server-only payment records (use the service role, never import in a client component).
 *
 * Flow: the verified PayPal order is saved first (recordPayment), then
 * grantPayment() adds the Premium time and credits in one atomic database step.
 * grantPayment is safe to call again for the same order: it never grants twice,
 * so a failed grant can simply be retried.
 */

export type PaymentRecord = {
  orderID: string;
  captureID?: string;
  userId: string;
  planId: string;
  amount: string;
  currency: string;
  days: number;
  credits: number;
};

export type StoredPayment = {
  paypal_order_id: string;
  user_id: string;
  status: string;
  amount: string;
  refunded_at: string | null;
};

const PAYMENT_COLUMNS = "paypal_order_id, user_id, status, amount, refunded_at";

export async function getPayment(orderID: string) {
  const { data, error } = await createAdminClient()
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .eq("paypal_order_id", orderID)
    .maybeSingle();
  if (error) throw error;
  return data as StoredPayment | null;
}

/** Finds a payment by its PayPal capture id (refund events can point at the capture). */
export async function getPaymentByCapture(captureID: string) {
  const { data, error } = await createAdminClient()
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .eq("capture_id", captureID)
    .maybeSingle();
  if (error) throw error;
  return data as StoredPayment | null;
}

/**
 * Undoes a payment's Premium time and unspent credits (once). With revoke=false it only
 * leaves a note on the payment, for partial refunds. Returns true if it revoked something.
 */
export async function reversePayment(orderID: string, reason: string, revoke: boolean) {
  const { data, error } = await createAdminClient().rpc("reverse_payment", {
    p_order: orderID,
    p_reason: reason.slice(0, 200),
    p_revoke: revoke,
  });
  if (error) throw error;
  return data === true;
}

/** Saves a verified, captured order. Saving the same order twice does nothing. */
export async function recordPayment(p: PaymentRecord) {
  const { error } = await createAdminClient()
    .from("payments")
    .upsert(
      {
        paypal_order_id: p.orderID,
        capture_id: p.captureID ?? null,
        user_id: p.userId,
        plan_id: p.planId,
        amount: p.amount,
        currency: p.currency,
        days: p.days,
        credits: p.credits,
      },
      { onConflict: "paypal_order_id", ignoreDuplicates: true },
    );
  if (error) throw error;
}

/** Adds the Premium time + credits for a recorded order, once. Returns the plan end date. */
export async function grantPayment(orderID: string): Promise<string | null> {
  const { data, error } = await createAdminClient().rpc("grant_payment", {
    p_order: orderID,
  });
  if (error) throw error;
  return (data as string | null) ?? null;
}