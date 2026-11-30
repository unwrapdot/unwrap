import { NextResponse } from "next/server";
import { createClient, currentUserId } from "@/lib/supabase/server";
import { getPayPalToken, paypalFetch } from "@/lib/paypal";
import { getPlan, PREMIUM_CURRENCY } from "@/lib/premium";

// Creates a PayPal order for the chosen plan. The price comes from the server's
// plan list, never from the browser, so it can't be tampered with.
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const userId = await currentUserId(supabase);
    if (!userId) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const plan = getPlan(body?.planId);
    if (!plan) {
      return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
    }

    const token = await getPayPalToken();
    const { ok, data } = await paypalFetch("/v2/checkout/orders", token, {
      intent: "CAPTURE",
      purchase_units: [
        {
          description: `Unwrap Premium - ${plan.name}`,
          custom_id: `${userId}:${plan.id}`,
          amount: { currency_code: PREMIUM_CURRENCY, value: plan.price },
        },
      ],
    });

    if (!ok || !data?.id) {
      console.error("PayPal create-order failed:", data);
      return NextResponse.json(
        { error: "PayPal could not create the order." },
        { status: 502 },
      );
    }
    return NextResponse.json({ id: data.id });
  } catch (err) {
    console.error("create-order error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}