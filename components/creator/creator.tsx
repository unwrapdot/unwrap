"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  Loader2,
  Lock,
  Palette,
  Play,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  occasions,
  themes,
  uid,
  type Experience,
  type PageInstance,
} from "@/lib/experience";
import { pageTypes } from "@/components/experience/registry";
import ExperienceViewer from "@/components/experience/ExperienceViewer";
import { Field, inputClass } from "@/components/experience/ui";
import {
  publishExperience,
  saveExperience,
  unlockPage,
  unpublishExperience,
} from "@/app/actions/experiences";
import type { SavedExperience } from "@/lib/data/experiences";
import type { Account, PremiumType } from "@/lib/data/account";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const makePage = (type: string): PageInstance => ({
  id: uid(),
  type,
  content: pageTypes[type].defaultContent(),
});

export default function Creator({
  occasionId,
  initial,
  account,
  premium,
  unlocked,
}: {
  occasionId: string;
  /** A saved experience to keep editing. Leave out to start a new one. */
  initial?: SavedExperience;
  /** Credits and plan of the signed-in user. */
  account: Account;
  /** Page types that cost credits to publish. */
  premium: PremiumType[];
  /** Premium page types already unlocked on this experience. */
  unlocked: string[];
}) {
  const occasion = occasions[occasionId];

  const [exp, setExp] = useState<Experience>(() =>
    initial
      ? {
          occasion: initial.occasion,
          themeId: initial.themeId,
          recipient: initial.recipient,
          sender: initial.sender,
          pages: initial.pages,
        }
      : {
          occasion: occasion.id,
          themeId: null,
          recipient: "",
          sender: "",
          pages: occasion.starterPages.map(makePage),
        }
  );

  /* ---------- saving ---------- */

  // The database row for this experience. Null until the first save creates it.
  const idRef = useRef<string | null>(initial?.id ?? null);
  const expRef = useRef(exp);
  // Last experience object that reached the database (reference comparison).
  const lastSavedRef = useRef<Experience | null>(initial ? exp : null);
  // Saves run one at a time, so a slow first save can't create two rows.
  const queueRef = useRef<Promise<boolean>>(Promise.resolve(true));

  const [savedExp, setSavedExp] = useState<Experience | null>(initial ? exp : null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveErrorCode, setSaveErrorCode] = useState<string | null>(null);

  const [credits, setCredits] = useState(account.credits);
  const [unlockedTypes, setUnlockedTypes] = useState<string[]>(unlocked);
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(initial?.expiresAt ?? null);
  const keptForever = initial?.keptForever ?? false;

  const [published, setPublished] = useState(initial?.status === "published");
  const [slug, setSlug] = useState<string | null>(initial?.slug ?? null);
  const [shareOpen, setShareOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    expRef.current = exp;
  }, [exp]);

  const doSave = async (): Promise<boolean> => {
    const snapshot = expRef.current;
    if (!snapshot.themeId) return true; // nothing worth saving before a theme is picked
    if (snapshot === lastSavedRef.current && idRef.current) return true;

    setSaving(true);
    setSaveError(null);
    setSaveErrorCode(null);
    const res = await saveExperience(idRef.current, snapshot);
    setSaving(false);

    if (!res.ok) {
      setSaveError(res.error);
      setSaveErrorCode(res.code ?? null);
      return false;
    }
    if (!idRef.current) {
      idRef.current = res.id;
      // Move to the edit URL without remounting, so a refresh reopens this draft.
      window.history.replaceState(null, "", `/edit/${res.id}`);
    }
    lastSavedRef.current = snapshot;
    setSavedExp(snapshot);
    return true;
  };

  const save = () => {
    queueRef.current = queueRef.current.then(doSave, doSave);
    return queueRef.current;
  };

  // Autosave 1.2s after the last change.
  const unsaved = exp.themeId !== null && exp !== savedExp;
  useEffect(() => {
    if (!unsaved) return;
    const t = setTimeout(() => void save(), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exp, unsaved]);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!unsaved && !saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, saving]);

  // Premium pages in this experience that still need unlocking (free plan only)
  const costOf = new Map(premium.map((p) => [p.type, p.cost]));
  const lockedTypes = account.isPro
    ? []
    : [...new Set(exp.pages.map((p) => p.type))].filter(
        (t) => costOf.has(t) && !unlockedTypes.includes(t)
      );
  const labelOf = (type: string) => pageTypes[type]?.label ?? type;
  const cheapest = lockedTypes.length
    ? Math.min(...lockedTypes.map((t) => costOf.get(t) ?? 1))
    : 0;

  /** Saves, then publishes (or just confirms, if it's already live). */
  const runPublish = async () => {
    setPublishing(true);
    setShareError(null);
    const saved = await save();
    if (!saved || !idRef.current) {
      setShareError("We couldn't save your changes yet. Try again in a moment.");
      setPublishing(false);
      return;
    }
    if (published && slug) {
      setPublishing(false);
      return;
    }
    const res = await publishExperience(idRef.current);
    setPublishing(false);
    if (!res.ok) return setShareError(res.error);
    setSlug(res.slug);
    setExpiresAt(res.expiresAt);
    setPublished(true);
  };

  const openShare = async () => {
    setShareOpen(true);
    setShareError(null);
    // Locked premium pages are handled inside the dialog (unlock, then publish)
    if (lockedTypes.length > 0) return;
    await runPublish();
  };

  const unlock = async (type: string) => {
    setUnlocking(type);
    setShareError(null);
    await save(); // makes sure the experience exists in the database
    if (!idRef.current) {
      setShareError("We couldn't save your changes yet. Try again in a moment.");
      setUnlocking(null);
      return;
    }
    const res = await unlockPage(idRef.current, type);
    setUnlocking(null);
    if (!res.ok) return setShareError(res.error);

    setCredits(res.credits);
    setUnlockedTypes((u) => [...u, type]);
    // That was the last locked page: carry on and publish / save
    if (lockedTypes.every((t) => t === type)) await runPublish();
  };

  const takeOffline = async () => {
    if (!idRef.current) return;
    setPublishing(true);
    setShareError(null);
    const res = await unpublishExperience(idRef.current);
    setPublishing(false);
    if (!res.ok) return setShareError(res.error);
    setPublished(false);
    setShareOpen(false);
  };

  const shareUrl =
    slug && typeof window !== "undefined" ? `${window.location.origin}/e/${slug}` : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the link is still selectable in the box.
    }
  };

  const [selected, setSelected] = useState<string>("details");
  const [adding, setAdding] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);

  const theme = exp.themeId ? themes[exp.themeId] : null;
  const selectedPage = exp.pages.find((p) => p.id === selected) ?? null;
  const previewPage = selectedPage ?? exp.pages[0] ?? null;

  /* ---------- actions ---------- */

  const addPage = (type: string) => {
    const page = makePage(type);
    setExp((e) => ({ ...e, pages: [...e.pages, page] }));
    setSelected(page.id);
    setAdding(false);
  };

  const removePage = (id: string) => {
    setExp((e) => ({ ...e, pages: e.pages.filter((p) => p.id !== id) }));
    setSelected("details");
  };

  const movePage = (id: string, dir: -1 | 1) =>
    setExp((e) => {
      const i = e.pages.findIndex((p) => p.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= e.pages.length) return e;
      const pages = [...e.pages];
      [pages[i], pages[j]] = [pages[j], pages[i]];
      return { ...e, pages };
    });

  const setContent = (id: string, content: unknown) =>
    setExp((e) => ({
      ...e,
      pages: e.pages.map((p) => (p.id === id ? { ...p, content } : p)),
    }));

  const goNext = () => {
    if (!previewPage) return;
    const i = exp.pages.findIndex((p) => p.id === previewPage.id);
    const next = exp.pages[i + 1];
    if (next) setSelected(next.id);
  };

  const hasNext =
    previewPage !== null &&
    exp.pages.findIndex((p) => p.id === previewPage.id) < exp.pages.length - 1;

  /* ---------- header ---------- */

  const header = (
    <header className="flex h-16 items-center justify-between border-b border-[#EEEAE5] px-5 md:px-10">
      <a href="/dashboard" className="text-lg font-bold tracking-[0.15em] sm:text-xl">
        UNWRAP
      </a>

      <span className="hidden text-xs text-[#A29A91] sm:block">
        {occasion.name} Creator
      </span>

      <div className="flex items-center gap-1 sm:gap-2">
        {theme && (
          <>
            <span
              className="mr-1 hidden items-center gap-1.5 text-xs text-[#A29A91] sm:flex"
              aria-live="polite"
            >
              {saving ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> Saving…
                </>
              ) : saveError ? (
                saveErrorCode === "premium_locked" ? (
                  <button
                    type="button"
                    onClick={() => void openShare()}
                    className="flex items-center gap-1 text-red-500 hover:underline"
                  >
                    <Lock size={12} /> Unlock to save
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void save()}
                    className="text-red-500 hover:underline"
                  >
                    Couldn&apos;t save · Retry
                  </button>
                )
              ) : unsaved ? (
                "Unsaved changes"
              ) : (
                <>
                  <Check size={12} /> Saved
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => setExp((e) => ({ ...e, themeId: null }))}
              aria-label="Change theme"
              className="flex items-center gap-2 rounded-full px-2 py-2 text-xs text-[#827B74] hover:bg-[#F4F0EB] sm:px-3"
            >
              <Palette size={15} />
              <span className="hidden sm:inline">Change theme</span>
            </button>

            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="flex items-center gap-2 rounded-full bg-[#292724] px-3 py-2 text-xs font-semibold text-white sm:px-4"
            >
              <Play size={12} fill="currentColor" /> Play
            </button>

            <button
              type="button"
              onClick={() => void openShare()}
              className="flex items-center gap-2 rounded-full bg-[#B87F83] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#A96E73] sm:px-4"
            >
              <Share2 size={13} /> {published ? "Share" : "Publish"}
            </button>

            <button
              type="button"
              onClick={() => setMobilePreview((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-[#EAE5DF] px-3 py-2 text-xs lg:hidden"
            >
              <Eye size={14} />
              {mobilePreview ? "Edit" : "Preview"}
            </button>
          </>
        )}
      </div>
    </header>
  );

  /* ---------- step 1: pick a theme ---------- */

  if (!theme) {
    return (
      <main className="min-h-screen overflow-x-clip bg-[#FCFBF9] text-[#292724]">
        {header}

        <div className="mx-auto max-w-4xl px-5 py-12 md:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
            {occasion.name}
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Choose a theme</h1>
          <p className="mt-2 text-sm text-[#827B74]">
            The theme sets the whole look. You&apos;ll add your own words and
            photos next.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {occasion.themes.map((id) => {
              const t = themes[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setExp((e) => ({ ...e, themeId: id }))}
                  className="overflow-hidden rounded-2xl border border-[#EAE5DF] text-left transition hover:-translate-y-1 hover:border-[#C58D8D] hover:shadow-lg"
                >
                  <div
                    className="flex h-44 items-center justify-center p-5"
                    style={{ backgroundColor: t.colors.background }}
                  >
                    <div
                      className="flex h-full w-3/4 flex-col items-center justify-center rounded-xl p-3 text-center shadow-sm"
                      style={{
                        backgroundColor: t.colors.card,
                        color: t.colors.ink,
                        backgroundImage: t.pattern?.image,
                        backgroundSize: t.pattern?.size,
                      }}
                    >
                      <p
                        className="text-[9px] uppercase tracking-[0.2em]"
                        style={{ color: t.colors.accent }}
                      >
                        A little something for
                      </p>
                      <p
                        className={`mt-1 text-xl ${
                          t.displayFont === "serif" ? "font-serif" : "font-semibold"
                        }`}
                      >
                        You
                      </p>
                      <div
                        className="mt-2 h-1 w-10 rounded-full"
                        style={{ backgroundColor: t.colors.accent }}
                      />
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <h3 className="font-semibold">{t.name}</h3>
                    <p className="mt-1 text-xs text-[#A29A91]">{t.vibe}</p>
                    <p className="mt-2 text-sm text-[#827B74]">{t.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  /* ---------- step 2: build the pages ---------- */

  const definition = selectedPage ? pageTypes[selectedPage.type] : null;
  const previewDef = previewPage ? pageTypes[previewPage.type] : null;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#FCFBF9] text-[#292724]">
      {header}

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[210px_minmax(0,1fr)_320px] lg:gap-8 lg:px-10 lg:py-8 xl:grid-cols-[230px_minmax(0,1fr)_380px] xl:gap-10">
        {/* Page list: a scrolling strip on phones, a left column from laptop size up */}
        <aside className={`min-w-0 ${mobilePreview ? "hidden lg:block" : "block"}`}>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A29A91]">
            Pages
          </p>

          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            <div className="w-52 shrink-0 lg:w-full">
              <ListItem
                active={selected === "details"}
                onClick={() => setSelected("details")}
                icon={<User size={16} />}
                label="Details"
                sub="Names"
              />
            </div>

            {exp.pages.map((page, i) => {
              const def = pageTypes[page.type];
              const Icon = def.icon;
              const active = selected === page.id;

              return (
                <div key={page.id} className="w-52 shrink-0 lg:w-full">
                  <ListItem
                    active={active}
                    onClick={() => setSelected(page.id)}
                    icon={<Icon size={16} />}
                    label={def.label}
                    sub={
                      lockedTypes.includes(page.type)
                        ? `Page ${i + 1} · Premium`
                        : `Page ${i + 1}`
                    }
                    trailing={
                      active ? (
                        <div className="flex shrink-0 flex-col gap-0.5">
                          <RowArrow
                            label="Move up"
                            disabled={i === 0}
                            onClick={() => movePage(page.id, -1)}
                          >
                            <ArrowUp size={13} />
                          </RowArrow>
                          <RowArrow
                            label="Move down"
                            disabled={i === exp.pages.length - 1}
                            onClick={() => movePage(page.id, 1)}
                          >
                            <ArrowDown size={13} />
                          </RowArrow>
                        </div>
                      ) : null
                    }
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E3D5D0] py-3 text-sm font-medium text-[#925F61] transition hover:border-[#C58D8D]"
          >
            <Plus size={16} /> Add page
          </button>

          {adding && (
            <div className="mt-2 space-y-1 rounded-2xl border border-[#EAE5DF] bg-white p-2">
              {occasion.pageTypes.map((type) => {
                const def = pageTypes[type];
                const Icon = def.icon;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addPage(type)}
                    className="flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-[#F8F0EC]"
                  >
                    <span className="mt-0.5 text-[#C58D8D]">
                      <Icon size={17} />
                    </span>
                    <span>
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {def.label}
                        {costOf.has(type) && !account.isPro && !unlockedTypes.includes(type) && (
                          <span className="flex items-center gap-1 rounded-full bg-[#F4E7E4] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#A66E70]">
                            <Lock size={9} /> Premium
                          </span>
                        )}
                      </span>
                      <span className="block text-xs text-[#827B74]">
                        {def.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

        </aside>

        {/* Editor */}
        <section className={`min-w-0 ${mobilePreview ? "hidden lg:block" : "block"}`}>
          {selected === "details" || !selectedPage || !definition ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                  Details
                </p>
                <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Who is it for?</h1>
                <p className="mt-2 text-sm text-[#827B74]">
                  These names are used across every page.
                </p>
              </div>

              <Field label="Their name">
                <input
                  className={inputClass}
                  placeholder="e.g. Alex"
                  value={exp.recipient}
                  onChange={(e) => setExp((x) => ({ ...x, recipient: e.target.value }))}
                />
              </Field>

              <Field label="Your name">
                <input
                  className={inputClass}
                  placeholder="Who is this from?"
                  value={exp.sender}
                  onChange={(e) => setExp((x) => ({ ...x, sender: e.target.value }))}
                />
              </Field>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                  {definition.label}
                </p>
                <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">
                  Edit this page
                </h1>
                <p className="mt-2 text-sm text-[#827B74]">
                  Change the words and photos. The design is set for you.
                </p>
              </div>

              <definition.Editor
                key={selectedPage.id}
                content={selectedPage.content}
                onChange={(content) => setContent(selectedPage.id, content)}
                meta={exp}
              />

              <button
                type="button"
                onClick={() => removePage(selectedPage.id)}
                className="flex items-center gap-1.5 pt-2 text-xs font-medium text-red-500 hover:underline"
              >
                <Trash2 size={13} /> Delete this page
              </button>
            </div>
          )}
        </section>

        {/* Live preview */}
        <aside
          className={`min-w-0 lg:sticky lg:top-8 lg:block lg:self-start ${
            mobilePreview ? "block" : "hidden"
          }`}
        >
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A29A91]">
              Live preview
            </p>
            <p className="mt-1 text-sm text-[#827B74]">
              This is how this page will look.
            </p>
          </div>

          <div
            className="flex min-h-[540px] items-center justify-center overflow-hidden rounded-3xl p-3 transition-colors duration-300 sm:p-6"
            style={{ backgroundColor: theme.colors.background }}
          >
            {previewPage && previewDef ? (
              <previewDef.View
                key={previewPage.id}
                content={previewPage.content}
                theme={theme}
                meta={exp}
                onNext={hasNext ? goNext : undefined}
                mode="edit"
              />
            ) : (
              <p className="text-sm" style={{ color: theme.colors.ink }}>
                Add a page to get started.
              </p>
            )}
          </div>

          <p className="mt-3 flex items-center justify-center gap-1 text-center text-xs text-[#A29A91]">
            <Check size={12} /> Theme: {theme.name}
            <Sparkles size={12} className="ml-1" />
          </p>
        </aside>
      </div>

      {playing && (
        <ExperienceViewer experience={exp} onClose={() => setPlaying(false)} />
      )}

      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share your experience"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShareOpen(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#827B74] hover:bg-[#F4F0EB]"
            >
              <X size={16} />
            </button>

            <h2 className="text-xl font-semibold">
              {lockedTypes.length > 0
                ? published
                  ? "Unlock to save your changes"
                  : "Unlock to publish"
                : shareError
                  ? "Couldn't publish"
                  : published && !publishing
                    ? "It's live 🎁"
                    : "Publishing…"}
            </h2>

            {lockedTypes.length > 0 ? (
              <div className="mt-3 space-y-4">
                <p className="text-sm text-[#827B74]">
                  {lockedTypes.length === 1
                    ? "This gift uses a premium page."
                    : "This gift uses premium pages."}{" "}
                  Unlock {lockedTypes.length === 1 ? "it" : "them"} with credits, or delete{" "}
                  {lockedTypes.length === 1 ? "that page" : "those pages"} to continue for free.
                </p>

                <ul className="space-y-2">
                  {lockedTypes.map((type) => {
                    const cost = costOf.get(type) ?? 1;
                    const afford = credits >= cost;
                    return (
                      <li
                        key={type}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE5DF] p-3"
                      >
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          <Lock size={14} className="text-[#A66E70]" /> {labelOf(type)}
                        </span>
                        <button
                          type="button"
                          disabled={!afford || unlocking !== null}
                          onClick={() => void unlock(type)}
                          className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#292724] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-40"
                        >
                          {unlocking === type && <Loader2 size={12} className="animate-spin" />}
                          Unlock · {plural(cost, "credit")}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <p className="text-xs text-[#A29A91]">
                  You have {plural(credits, "credit")}.
                  {credits < cheapest && " Buying credits isn't available yet."}
                </p>

                {shareError && (
                  <p role="alert" className="text-sm text-red-500">
                    {shareError}
                  </p>
                )}
              </div>
            ) : shareError ? (
              <p role="alert" className="mt-3 text-sm text-red-500">
                {shareError}
              </p>
            ) : publishing && !published ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-[#827B74]">
                <Loader2 size={14} className="animate-spin" /> Saving and creating your link…
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-[#827B74]">
                  Anyone with this link can open it. Changes you make here show up
                  on the link automatically.
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <input
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className={inputClass}
                    aria-label="Share link"
                  />
                  <button
                    type="button"
                    onClick={() => void copyLink()}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#292724] px-4 py-3 text-xs font-semibold text-white"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <p className="mt-3 text-xs text-[#A29A91]">
                  {account.isPro || keptForever
                    ? "This link stays live."
                    : expiresAt
                      ? `This free link stays live until ${new Date(expiresAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}.`
                      : "Free links end a week after the occasion."}
                </p>

                <button
                  type="button"
                  onClick={() => void takeOffline()}
                  disabled={publishing}
                  className="mt-5 text-xs font-medium text-red-500 hover:underline disabled:opacity-50"
                >
                  Take it offline
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

/* ---------- small pieces ---------- */

function ListItem({
  active,
  onClick,
  icon,
  label,
  sub,
  trailing,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  sub: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border p-3 transition ${
        active
          ? "border-[#C58D8D] bg-[#FAF2F0]"
          : "border-[#EAE5DF] bg-white hover:border-[#D9B5B3]"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            active ? "bg-[#EBD5D2] text-[#A66E70]" : "bg-[#F4F0EB] text-[#827B74]"
          }`}
        >
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{label}</span>
          <span className="block text-[11px] text-[#A29A91]">{sub}</span>
        </span>
      </button>
      {trailing}
    </div>
  );
}

function RowArrow({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-6 w-7 items-center justify-center rounded-md border border-[#EAE5DF] bg-white text-[#827B74] transition hover:bg-[#F4F0EB] hover:text-[#292724] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white"
    >
      {children}
    </button>
  );
}