/**
 * The database functions in supabase/freemium.sql raise short error codes
 * ("limit_reached", "premium_locked: wrapped", ...). This turns them into
 * messages people can understand.
 */
export type ActionError = {
  ok: false;
  error: string;
  /** Machine-readable reason, so the UI can offer the right next step. */
  code?:
    | "limit_reached"
    | "premium_locked"
    | "not_enough_credits"
    | "not_signed_in"
    | "not_found";
};

const GENERIC = "Something went wrong. Please try again.";

export function mapDbError(message: string | undefined): ActionError {
  const m = (message ?? "").trim();

  if (m === "not_signed_in") {
    return { ok: false, code: "not_signed_in", error: "Please sign in again." };
  }
  if (m === "not_found") {
    return { ok: false, code: "not_found", error: "This experience no longer exists." };
  }
  if (m === "missing_theme") {
    return { ok: false, error: "Pick a theme and add at least one page first." };
  }
  if (m === "limit_reached") {
    return {
      ok: false,
      code: "limit_reached",
      error:
        "Free accounts can have 3 live experiences at a time. Take one offline or delete one to publish this.",
    };
  }
  if (m === "not_enough_credits") {
    return { ok: false, code: "not_enough_credits", error: "You don't have enough credits." };
  }
  if (m.startsWith("premium_locked")) {
    return {
      ok: false,
      code: "premium_locked",
      error: "This gift uses a premium page that isn't unlocked yet.",
    };
  }
  return { ok: false, error: GENERIC };
}

/**
 * The date of the occasion, taken from the first countdown page, as YYYY-MM-DD.
 * publish_experience() uses it to decide when a free link expires.
 */
export function findEventDate(pages: unknown): string | null {
  if (!Array.isArray(pages)) return null;
  for (const page of pages) {
    if (!page || typeof page !== "object") continue;
    const p = page as { type?: unknown; content?: unknown };
    if (p.type !== "countdown" || !p.content || typeof p.content !== "object") continue;
    const opensAt = (p.content as { opensAt?: unknown }).opensAt;
    if (typeof opensAt !== "string" || !opensAt) continue;
    const t = new Date(opensAt);
    if (!Number.isNaN(t.getTime())) return t.toISOString().slice(0, 10);
  }
  return null;
}
