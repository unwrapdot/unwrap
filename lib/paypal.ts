// Server-only helpers for talking to PayPal.
// PAYPAL_API_BASE: https://api-m.sandbox.paypal.com (testing) or https://api-m.paypal.com (live)

const BASE = process.env.PAYPAL_API_BASE ?? "https://api-m.sandbox.paypal.com";

export async function getPayPalToken(): Promise<string> {
  const id = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_SECRET;
  if (!id || !secret) throw new Error("Missing PayPal keys");

  const res = await fetch(`${BASE}/v1/oauth2/token`, {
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
  const res = await fetch(`${BASE}${path}`, {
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
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}