"use server";

import { revalidatePath } from "next/cache";
import { createClient, currentUserId } from "@/lib/supabase/server";
import { parseExperience } from "@/lib/data/validate";
import { UUID } from "@/lib/data/experiences";
import { findEventDate, mapDbError, type ActionError } from "@/lib/data/rpc-errors";

type Ok<T = object> = { ok: true } & T;
type Fail = ActionError;

const NOT_SIGNED_IN: Fail = { ok: false, error: "Please sign in again." };
const GENERIC: Fail = { ok: false, error: "Something went wrong. Please try again." };

/**
 * Saves a draft. With no id it creates the row; with an id it updates it.
 * Ownership is enforced by row level security as well as the user_id check.
 */
export async function saveExperience(
  id: string | null,
  input: unknown
): Promise<Ok<{ id: string; updatedAt: string }> | Fail> {
  const parsed = parseExperience(input);
  if (!parsed.ok) return parsed;
  if (id !== null && !UUID.test(id)) return GENERIC;

  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return NOT_SIGNED_IN;

  const e = parsed.value;
  const fields = {
    occasion: e.occasion,
    theme_id: e.themeId,
    recipient: e.recipient,
    sender: e.sender,
    pages: e.pages,
  };

  if (id === null) {
    const { data, error } = await supabase
      .from("experiences")
      .insert({ ...fields, user_id: userId })
      .select("id, updated_at")
      .single();
    if (error || !data) return GENERIC;
    revalidatePath("/dashboard");
    return { ok: true, id: data.id, updatedAt: data.updated_at };
  }

  const { data, error } = await supabase
    .from("experiences")
    .update(fields)
    .eq("id", id)
    .select("id, updated_at")
    .maybeSingle();
  if (error) {
    // A live gift can't take a premium page that isn't unlocked yet
    if (error.message?.startsWith("premium_locked")) {
      return {
        ok: false,
        code: "premium_locked",
        error: "Unlock the premium page to save these changes to your live gift.",
      };
    }
    return GENERIC;
  }
  if (!data) return { ok: false, error: "This experience no longer exists." };
  return { ok: true, id: data.id, updatedAt: data.updated_at };
}

/**
 * Makes an experience public. All the rules (3 live gifts on the free plan,
 * premium pages, expiry) live in the publish_experience() database function,
 * so they can't be skipped. Re-publishing keeps the same link.
 */
export async function publishExperience(
  id: string
): Promise<Ok<{ slug: string; expiresAt: string | null }> | Fail> {
  if (!UUID.test(id)) return GENERIC;

  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return NOT_SIGNED_IN;

  const { data: row, error: readError } = await supabase
    .from("experiences")
    .select("pages")
    .eq("id", id)
    .maybeSingle();
  if (readError) return GENERIC;
  if (!row) return { ok: false, error: "This experience no longer exists." };
  if (!Array.isArray(row.pages) || row.pages.length === 0) {
    return { ok: false, error: "Pick a theme and add at least one page first." };
  }

  const { data, error } = await supabase.rpc("publish_experience", {
    p_experience: id,
    p_event_date: findEventDate(row.pages),
  });
  if (error) return mapDbError(error.message);

  const result = data as { slug?: string; expires_at?: string } | null;
  if (!result?.slug) return GENERIC;

  revalidatePath("/dashboard");
  return { ok: true, slug: result.slug, expiresAt: result.expires_at ?? null };
}

/** Takes the public link offline. The slug is kept so republishing restores the same link. */
export async function unpublishExperience(id: string): Promise<Ok | Fail> {
  if (!UUID.test(id)) return GENERIC;

  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return NOT_SIGNED_IN;

  const { error } = await supabase.rpc("unpublish_experience", { p_experience: id });
  if (error) return mapDbError(error.message);

  revalidatePath("/dashboard");
  return { ok: true };
}

/** Spends credits to unlock one premium page type on one experience. Returns the new balance. */
export async function unlockPage(
  id: string,
  pageType: string
): Promise<Ok<{ credits: number }> | Fail> {
  if (!UUID.test(id) || typeof pageType !== "string" || pageType.length > 40) return GENERIC;

  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return NOT_SIGNED_IN;

  const { error } = await supabase.rpc("unlock_page", {
    p_experience: id,
    p_type: pageType,
  });
  if (error) return mapDbError(error.message);

  const { data: profile } = await supabase
    .from("profiles")
    .select("credits")
    .maybeSingle();

  revalidatePath("/dashboard");
  return { ok: true, credits: profile?.credits ?? 0 };
}

/** Deletes an experience and (best effort) the photos it used. */
export async function deleteExperience(id: string): Promise<Ok | Fail> {
  if (!UUID.test(id)) return GENERIC;

  const supabase = await createClient();
  const userId = await currentUserId(supabase);
  if (!userId) return NOT_SIGNED_IN;

  const { data: row } = await supabase
    .from("experiences")
    .select("pages")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("experiences").delete().eq("id", id);
  if (error) return GENERIC;

  if (row) {
    const paths = photoPaths(row.pages, userId);
    if (paths.length) await supabase.storage.from("experience-photos").remove(paths);
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

/** Finds this user's storage paths mentioned anywhere in a page's content. */
function photoPaths(value: unknown, userId: string, out = new Set<string>()): string[] {
  const marker = "/storage/v1/object/public/experience-photos/";
  if (typeof value === "string") {
    const i = value.indexOf(marker);
    if (i >= 0) {
      const path = decodeURIComponent(value.slice(i + marker.length).split("?")[0]);
      // Only ever delete files inside the caller's own folder.
      if (path.startsWith(`${userId}/`) && !path.includes("..")) out.add(path);
    }
  } else if (Array.isArray(value)) {
    value.forEach((v) => photoPaths(v, userId, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((v) => photoPaths(v, userId, out));
  }
  return [...out];
}
