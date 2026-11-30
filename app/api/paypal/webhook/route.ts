import { NextResponse } from "next/server";
import { verifyWebhook } from "@/lib/paypal";
import { getPlan, PREMIUM_CURRENCY } from "@/lib/premium";
import {
  getPayment,
  getPaymentByCapture,
  grantPayment,
  recordPayment,
  reversePayment,
  type StoredPayment,
} from "@/lib/data/premium";

// PayPal calls this directly (no login). Setup in the PayPal developer dashboard:
//   Webhook URL: https://YOUR-DOMAIN/api/paypal/webhook
//   Events: PAYMENT.CAPTURE.COMPLETED, PAYMENT.CAPTURE.REFUNDED, PAYMENT.CAPTURE.REVERSED
//   Then put the webhook's id in PAYPAL_WEBHOOK_ID.
//
// Status codes matter: 200 = "got it, don't retry", 400 = not from PayPal,
// 500 = something on our side failed, so PayPal retries later.
//
// Refund policy (edit reverse_payment() in supabase/paypal-webhook.sql to change it):
//   full refund or chargeback -> remove the plan days and unspent credits
//   partial refund            -> only leave a note on the payment

type PayPalResource = {
  id?: string;
  custom_id?: string;
  status?: string;
  amount?: { value?: string; currency_code?: string };
  supplementary_data?: { related_ids?: { order_id?: string } };
  links?: { rel?: string; href?: string }[];
};

export async function POST(request: Request) {
  const raw = await request.text();

  let event: { event_type?: string; resource?: PayPalResource };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad body." }, { status: 400 });
  }

  try {
    if (!(await verifyWebhook(request.headers, event))) {
      return NextResponse.json({ error: "Bad signature." }, { status: 400 });
    }

    const resource = event.resource ?? {};
    switch (event.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED":
        await onCaptureCompleted(resource);
        break;
      case "PAYMENT.CAPTURE.REFUNDED":
      case "PAYMENT.CAPTURE.REVERSED":
        await onMoneyReturned(event.event_type, resource);
        break;
      default:
        break; // events we don't use: acknowledge and ignore
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("paypal webhook error:", event.event_type, err);
    return NextResponse.json({ error: "Try again later." }, { status: 500 });
  }
}

/** A capture finished. Covers customers who paid but never came back to our capture route. */
async function onCaptureCompleted(capture: PayPalResource) {
  const orderID = capture.supplementary_data?.related_ids?.order_id;
  if (!orderID || !capture.id) {
    console.error("webhook: capture without order id", capture.id);
    return;
  }

  const existing = await getPayment(orderID);
  if (existing) {
    if (!existing.refunded_at) await grantPayment(orderID); // safe to repeat: never grants twice
    return;
  }

  // Same checks as /api/paypal/capture-order: the money must match the plan and the user.
  const [userId, planId] = String(capture.custom_id ?? "").split(":");
  const plan = getPlan(planId);
  if (
    capture.status !== "COMPLETED" ||
    !userId ||
    !plan ||
    capture.amount?.value !== plan.price ||
    capture.amount?.currency_code !== PREMIUM_CURRENCY
  ) {
    console.error("webhook: capture did not verify", capture.id);
    return; // not one of ours (or tampered with): nothing to grant
  }

  await recordPayment({
    orderID,
    captureID: capture.id,
    userId,
    planId: plan.id,
    amount: plan.price,
    currency: PREMIUM_CURRENCY,
    days: plan.days,
    credits: plan.credits,
  });
  await grantPayment(orderID);
}

/** A refund or chargeback happened on a capture. */
async function onMoneyReturned(type: string, refund: PayPalResource) {
  const payment = await findPayment(refund);
  if (!payment) {
    console.error("webhook: no matching payment for", type, refund.id);
    return; // not ours, or recorded under another environment
  }

  const returned = Number(refund.amount?.value ?? "0");
  const paid = Number(payment.amount);
  const isFull = type === "PAYMENT.CAPTURE.REVERSED" || (returned > 0 && returned >= paid);

  const revoked = await reversePayment(
    payment.paypal_order_id,
    `${type} ${refund.id ?? ""} ${refund.amount?.value ?? "?"}`.trim(),
    isFull,
  );
  if (revoked) console.warn("webhook: revoked Premium for order", payment.paypal_order_id);
}

async function findPayment(refund: PayPalResource): Promise<StoredPayment | null> {
  const orderID = refund.supplementary_data?.related_ids?.order_id;
  if (orderID) {
    const byOrder = await getPayment(orderID);
    if (byOrder) return byOrder;
  }
  // Refund objects link back to their capture: .../v2/payments/captures/<id>
  const up = refund.links?.find((l) => l.rel === "up")?.href ?? "";
  const captureID = up.split("/captures/")[1]?.split(/[/?]/)[0];
  return captureID ? getPaymentByCapture(captureID) : null;
}