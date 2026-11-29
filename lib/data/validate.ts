import { occasions, themes, type Experience } from "@/lib/experience";

export const LIMITS = {
  name: 80,
  pages: 30,
  pageId: 40,
  pagesJsonBytes: 250_000,
} as const;

type Result = { ok: true; value: Experience } | { ok: false; error: string };

/**
 * Never trust what the browser sends. Checks the shape and size of an
 * experience before it is written to the database.
 */
export function parseExperience(input: unknown): Result {
  if (!input || typeof input !== "object") return fail("Invalid experience.");
  const raw = input as Record<string, unknown>;

  const occasion = typeof raw.occasion === "string" ? occasions[raw.occasion] : undefined;
  if (!occasion || !occasion.available) return fail("Unknown occasion.");

  let themeId: string | null = null;
  if (raw.themeId !== null && raw.themeId !== undefined) {
    if (
      typeof raw.themeId !== "string" ||
      !themes[raw.themeId] ||
      !occasion.themes.includes(raw.themeId)
    ) {
      return fail("Unknown theme.");
    }
    themeId = raw.themeId;
  }

  const recipient = str(raw.recipient);
  const sender = str(raw.sender);
  if (recipient === null || sender === null) return fail("Names are too long.");

  if (!Array.isArray(raw.pages) || raw.pages.length > LIMITS.pages) {
    return fail(`An experience can have at most ${LIMITS.pages} pages.`);
  }

  const seen = new Set<string>();
  const pages: Experience["pages"] = [];
  for (const p of raw.pages) {
    if (!p || typeof p !== "object") return fail("Invalid page.");
    const { id, type, content } = p as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      !id ||
      id.length > LIMITS.pageId ||
      seen.has(id) ||
      typeof type !== "string" ||
      !occasion.pageTypes.includes(type) ||
      content === undefined
    ) {
      return fail("Invalid page.");
    }
    seen.add(id);
    pages.push({ id, type, content });
  }

  let bytes: number;
  try {
    bytes = new TextEncoder().encode(JSON.stringify(pages)).length;
  } catch {
    return fail("Invalid page content.");
  }
  if (bytes > LIMITS.pagesJsonBytes) return fail("This experience is too large to save.");

  return { ok: true, value: { occasion: occasion.id, themeId, recipient, sender, pages } };
}

function str(v: unknown): string | null {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string" || v.length > LIMITS.name) return null;
  return v;
}

function fail(error: string): Result {
  return { ok: false, error };
}
