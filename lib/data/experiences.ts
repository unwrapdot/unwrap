import { createClient } from "@/lib/supabase/server";
import type { Experience } from "@/lib/experience";

/** An experience as stored in the database. */
export type SavedExperience = Experience & {
  id: string;
  status: "draft" | "published";
  slug: string | null;
  updatedAt: string;
  /** When the free link ends. Null if it never expires or isn't published. */
  expiresAt: string | null;
  keptForever: boolean;
};

type Row = {
  id: string;
  occasion: string;
  theme_id: string | null;
  recipient: string;
  sender: string;
  pages: Experience["pages"];
  status: "draft" | "published";
  slug: string | null;
  updated_at: string;
  expires_at: string | null;
  kept_forever: boolean;
};

const COLUMNS =
  "id, occasion, theme_id, recipient, sender, pages, status, slug, updated_at, expires_at, kept_forever";

const toSaved = (r: Row): SavedExperience => ({
  id: r.id,
  occasion: r.occasion,
  themeId: r.theme_id,
  recipient: r.recipient,
  sender: r.sender,
  pages: r.pages,
  status: r.status,
  slug: r.slug,
  updatedAt: r.updated_at,
  expiresAt: r.expires_at,
  keptForever: r.kept_forever,
});

/** The signed-in user's experiences, newest first. Row level security does the filtering. */
export async function listMyExperiences(): Promise<SavedExperience[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("experiences")
    .select(COLUMNS)
    .order("updated_at", { ascending: false });

  if (error) throw new Error("Couldn't load your creations.");
  return (data as Row[]).map(toSaved);
}

/** One of the signed-in user's experiences, or null if it isn't theirs / doesn't exist. */
export async function getMyExperience(id: string): Promise<SavedExperience | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("experiences")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Couldn't load this experience.");
  return data ? toSaved(data as Row) : null;
}

export type PublishedExperience = {
  experience: Experience;
  /** The free link has ended, so the gift shouldn't be shown. */
  expired: boolean;
  /** Show the "Made with Unwrap" footer (free accounts). */
  watermark: boolean;
};

/** A published experience by its public slug (works for signed-out visitors). */
export async function getPublishedExperience(slug: string): Promise<PublishedExperience | null> {
  if (!SLUG.test(slug)) return null;
  const supabase = await createClient();
  const [content, status] = await Promise.all([
    supabase.rpc("get_published_experience", { p_slug: slug }),
    supabase.rpc("public_experience_status", { p_slug: slug }),
  ]);

  if (content.error) throw new Error("Couldn't load this experience.");
  const row = (
    content.data as Pick<Row, "occasion" | "theme_id" | "recipient" | "sender" | "pages">[] | null
  )?.[0];
  if (!row) return null;

  // If the status check is unavailable, show the gift normally rather than hiding it.
  const state = (
    status.data as { expired: boolean; show_watermark: boolean }[] | null
  )?.[0];

  return {
    experience: {
      occasion: row.occasion,
      themeId: row.theme_id,
      recipient: row.recipient,
      sender: row.sender,
      pages: row.pages,
    },
    expired: state?.expired ?? false,
    watermark: state?.show_watermark ?? false,
  };
}

/**
 * Has this gift's free link already ended? Matches public_experience_status() in the
 * database: kept-forever gifts never end, and after a monthly plan lapses the owner's
 * links get a 30 day grace period.
 */
export function isEnded(e: SavedExperience, planUntil: string | null): boolean {
  if (e.status !== "published" || e.keptForever || e.expiresAt === null) return false;
  const now = Date.now();
  const graceUntil = planUntil ? new Date(planUntil).getTime() + 30 * 86_400_000 : 0;
  return new Date(e.expiresAt).getTime() <= now && graceUntil <= now;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLUG = /^[A-Za-z0-9_-]{6,32}$/;
