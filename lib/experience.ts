import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  THEMES: fixed looks. Users can pick one, but can't restyle it.     */
/* ------------------------------------------------------------------ */

export type Theme = {
  id: string;
  name: string;
  description: string;
  vibe: string;
  colors: { background: string; card: string; ink: string; accent: string };
  displayFont: "serif" | "sans";
  frame: "polaroid" | "soft"; // how photos are framed
  pattern?: { image: string; size: string };
};

export const themes: Record<string, Theme> = {
  scrapbook: {
    id: "scrapbook",
    name: "Scrapbook",
    description: "Tape, polaroids and little moments.",
    vibe: "Romantic & nostalgic",
    colors: {
      background: "#F8E9E5",
      card: "#F5EBDD",
      ink: "#493C35",
      accent: "#D99DA0",
    },
    displayFont: "serif",
    frame: "polaroid",
    pattern: {
      image: "radial-gradient(#B9A58F 0.7px, transparent 0.7px)",
      size: "12px 12px",
    },
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    description: "A dreamy experience under the stars.",
    vibe: "Dreamy & cinematic",
    colors: {
      background: "#171C36",
      card: "#242B4B",
      ink: "#F6F1FF",
      accent: "#B7A7F4",
    },
    displayFont: "sans",
    frame: "soft",
    pattern: {
      image: "radial-gradient(#B7A7F4 1px, transparent 1px)",
      size: "26px 26px",
    },
  },
};

/* ------------------------------------------------------------------ */
/*  OCCASIONS: which themes and page types each one offers             */
/* ------------------------------------------------------------------ */

export type Occasion = {
  id: string;
  name: string;
  available: boolean;
  themes: string[]; // ids from `themes`
  pageTypes: string[]; // ids from the page registry
  starterPages: string[]; // pages a new experience starts with
};

export const occasions: Record<string, Occasion> = {
  birthday: {
    id: "birthday",
    name: "Birthday",
    available: true,
    themes: ["scrapbook", "midnight"],
    pageTypes: ["countdown", "letter", "wrapped"],
    starterPages: ["countdown", "wrapped", "letter"],
  },
  anniversary: {
    id: "anniversary",
    name: "Anniversary",
    available: false, // flip to true when you're ready
    themes: ["scrapbook", "midnight"],
    pageTypes: ["countdown", "letter", "wrapped"],
    starterPages: ["countdown", "letter"],
  },
};

/* ------------------------------------------------------------------ */
/*  EXPERIENCE DATA: this is what gets saved and published later       */
/* ------------------------------------------------------------------ */

export type ExperienceMeta = { recipient: string; sender: string };

export type PageInstance = { id: string; type: string; content: unknown };

export type Experience = ExperienceMeta & {
  occasion: string;
  themeId: string | null;
  pages: PageInstance[];
};

/* ------------------------------------------------------------------ */
/*  PAGE TYPES: each is an editor (words/photos) + a themed view       */
/* ------------------------------------------------------------------ */

export type EditorProps<C> = {
  content: C;
  onChange: (content: C) => void;
  meta: ExperienceMeta;
};

export type ViewProps<C> = {
  content: C;
  theme: Theme;
  meta: ExperienceMeta;
  onNext?: () => void;
  /** "edit" = shown in the editor's preview (no autoplay). Default is "play". */
  mode?: "edit" | "play";
};

export type PageDefinition<C> = {
  type: string;
  label: string;
  description: string;
  icon: LucideIcon;
  defaultContent: () => C;
  Editor: ComponentType<EditorProps<C>>;
  View: ComponentType<ViewProps<C>>;
};

/** Lets the registry hold page types with different content shapes. */
export const definePage = <C,>(def: PageDefinition<C>) =>
  def as unknown as PageDefinition<unknown>;

/* ------------------------------------------------------------------ */
/*  HELPERS                                                            */
/* ------------------------------------------------------------------ */

export const uid = () => Math.random().toString(36).slice(2, 9);

/** Fills in names. Writing [their name] or [your name] in any text swaps in the real name. */
export const fill = (text: string, meta: ExperienceMeta) =>
  text
    .replace(/\{recipient\}|\[their name\]/gi, meta.recipient || "Someone special")
    .replace(/\{sender\}|\[your name\]/gi, meta.sender || "someone who loves you");

/** datetime-local value (local time) -> ISO UTC, so countdowns are right in any time zone */
export const fromInput = (value: string) =>
  value ? new Date(value).toISOString() : "";

/** ISO UTC -> datetime-local value in the viewer's local time */
export const toInput = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
};