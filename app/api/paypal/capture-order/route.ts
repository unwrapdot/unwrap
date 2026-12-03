import { NextResponse } from "next/server";
import { createClient, currentUserId } from "@/lib/supabase/server";
import { getPayPalToken, paypalFetch, paypalGet } from "@/lib/paypal";
import { getPlan, PREMIUM_CURRENCY } from "@/lib/premium";
import { getPayment, grantPayment, recordPayment } from "@/lib/data/premium";

// Captures the approved PayPal order, checks it is really paid, saves it, then grants Premium.
// Safe to call again for the same order: money is never taken or granted twice.
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const userId = await currentUserId(supabase);
    if (!userId) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const orderID = typeof body?.orderID === "string" ? body.orderID : "";
    if (!orderID || orderID.length > 64) {
      return NextResponse.json({ error: "Missing order id." }, { status: 400 });
    }

    // Already captured earlier (for example the grant failed last time)? Just finish the grant.
    const existing = await getPayment(orderID);
    if (existing) {
      if (existing.user_id !== userId) {
        return NextResponse.json({ error: "This order belongs to another account." }, { status: 403 });
      }
      if (existing.refunded_at) {
        return NextResponse.json({ error: "This payment was refunded." }, { status: 409 });
      }
      const until = await grantPayment(orderID);
      return NextResponse.json({ ok: true, planUntil: until });
    }

    const token = await getPayPalToken();
    let { ok, data } = await paypalFetch(
      `/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`,
      token,
    );

    // Captured before but never saved on our side: read the order instead of capturing again.
    const alreadyCaptured =
      !ok &&
      Array.isArray(data?.details) &&
      data.details.some((d: { issue?: string }) => d?.issue === "ORDER_ALREADY_CAPTURED");
    if (alreadyCaptured) {
      ({ ok, data } = await paypalGet(`/v2/checkout/orders/${encodeURIComponent(orderID)}`, token));
    }

    if (!ok) {
      console.error("PayPal capture failed:", data);
      return NextResponse.json(
        { error: "PayPal could not capture the payment." },
        { status: 502 },
      );
    }

    const unit = data?.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    const [orderUser, planId] = String(capture?.custom_id ?? unit?.custom_id ?? "").split(":");
    const plan = getPlan(planId);

    // PayPal took the money but is holding it (for example PENDING_REVIEW). Everything else
    // checks out, so don't grant yet and don't call it an error: the webhook
    // (PAYMENT.CAPTURE.COMPLETED) grants Premium automatically once PayPal clears the payment.
    if (
      data.status === "COMPLETED" &&
      capture?.status === "PENDING" &&
      plan &&
      orderUser === userId &&
      capture?.amount?.value === plan.price &&
      capture?.amount?.currency_code === PREMIUM_CURRENCY
    ) {
      console.warn("PayPal payment pending:", orderID, capture?.status_details?.reason);
      return NextResponse.json({ pending: true, orderID }, { status: 202 });
    }

    // Make sure the money is real and matches the plan and the logged-in user
    if (
      data.status !== "COMPLETED" ||
      capture?.status !== "COMPLETED" ||
      !plan ||
      orderUser !== userId ||
      capture?.amount?.value !== plan.price ||
      capture?.amount?.currency_code !== PREMIUM_CURRENCY
    ) {
      console.error("PayPal capture did not verify:", {
        orderStatus: data.status,
        captureStatus: capture?.status,
        captureStatusDetails: capture?.status_details,
        planFound: Boolean(plan),
        sameUser: orderUser === userId,
        paidAmount: capture?.amount,
        expectedAmount: plan ? { value: plan.price, currency_code: PREMIUM_CURRENCY } : null,
      });
      return NextResponse.json(
        { error: "Payment could not be verified. If you were charged, contact support." },
        { status: 400 },
      );
    }

    // Save the paid order FIRST, so it is never lost even if the grant fails
    await recordPayment({
      orderID,
      captureID: typeof capture?.id === "string" ? capture.id : undefined,
      userId,
      planId: plan.id,
      amount: plan.price,
      currency: PREMIUM_CURRENCY,
      days: plan.days,
      credits: plan.credits,
    });
    const until = await grantPayment(orderID);
    return NextResponse.json({ ok: true, planUntil: until });
  } catch (err) {
    // Details stay in the server log; the browser only gets a generic message
    console.error("capture-order error:", err);
    return NextResponse.json(
      { error: "Something went wrong. If you were charged, contact support." },
      { status: 500 },
    );
  }
}