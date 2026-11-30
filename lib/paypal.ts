// Server-only helpers for talking to PayPal.
// PAYPAL_API_BASE: https://api-m.sandbox.paypal.com (testing) or https://api-m.paypal.com (live)

// Never silently fall back to the sandbox in production: sandbox "payments" are fake.
function getBase(): string {
  const base = process.env.PAYPAL_API_BASE;
  if (base) return base;
  if (process.env.NODE_ENV === "production") {
    throw new Error("PAYPAL_API_BASE is not set");
  }
  return "https://api-m.sandbox.paypal.com";
}

export async function getPayPalToken(): Promise<string> {
  const id = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_SECRET;
  if (!id || !secret) throw new Error("Missing PayPal keys");

  const res = await fetch(`${getBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("PayPal login failed");
  const data = await res.json();
  return data.access_token as string;
}

export async function paypalFetch(path: string, token: string, body?: unknown) {
  const res = await fetch(`${getBase()}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

/** Reads an order back from PayPal (used to finish an order that was captured earlier). */
export async function paypalGet(path: string, token: string) {
  const res = await fetch(`${getBase()}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

/**
 * Asks PayPal to verify that a webhook call really came from PayPal.
 * Needs PAYPAL_WEBHOOK_ID (the id PayPal shows for your webhook). Fails closed.
 */
export async function verifyWebhook(headers: Headers, event: unknown): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) throw new Error("Missing PAYPAL_WEBHOOK_ID");

  const h = (name: string) => headers.get(name) ?? "";
  if (!h("paypal-transmission-sig")) return false;

  const token = await getPayPalToken();
  const { ok, data } = await paypalFetch("/v1/notifications/verify-webhook-signature", token, {
    auth_algo: h("paypal-auth-algo"),
    cert_url: h("paypal-cert-url"),
    transmission_id: h("paypal-transmission-id"),
    transmission_sig: h("paypal-transmission-sig"),
    transmission_time: h("paypal-transmission-time"),
    webhook_id: webhookId,
    webhook_event: event,
  });
  return ok && data?.verification_status === "SUCCESS";
}