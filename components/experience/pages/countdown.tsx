"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Clock3, Gift, Heart, Lock, Sparkles, Star } from "lucide-react";
import {
  definePage,
  fill,
  fromInput,
  toInput,
  type EditorProps,
  type ViewProps,
} from "@/lib/experience";
import { Field, inputClass } from "../ui";

type Content = {
  opensAt: string; // ISO (UTC), or "" for no countdown
  eyebrow: string;
  heading: string;
  subtitle: string;
  waitingLabel: string;
  readyTitle: string;
  readyMessage: string;
  footer: string;
};

/* ------------------------------------------------------------------ */
/*  COLORS: one "look" per theme. Layout and animation are shared.     */
/*  To color the countdown for a new theme, add an entry to LOOKS.     */
/*  Themes without an entry fall back to the Midnight look.            */
/* ------------------------------------------------------------------ */

type Look = {
  frame: CSSProperties; // card background (+ pattern)
  ink: string; // main text
  soft: string; // secondary text
  accent: string; // small labels, hearts, icons
  glow: [string, string, string]; // big blurred blobs
  chip: { border: string; bg: string };
  tile: { bg: string; border: string };
  box: { bg: string; border: string; shadow: string };
  lid: { bg: string; border: string; shadow: string };
  halo: { outer: string; inner: string }; // light behind the gift
  beam: string; // light shooting out when it opens
  button: { bg: string; text: string; border: string; shadow: string };
  deco: string; // floating symbols
  sparks: [string, string, string];
  flash: string; // flash before the next page
};

const MIDNIGHT: Look = {
  frame: { background: "linear-gradient(135deg,#090914,#17132b,#0c0b18)" },
  ink: "#ffffff",
  soft: "rgba(233,213,255,0.8)",
  accent: "#f9a8d4",
  glow: ["rgba(147,51,234,0.10)", "rgba(236,72,153,0.10)", "rgba(99,102,241,0.10)"],
  chip: { border: "rgba(249,168,212,0.2)", bg: "rgba(255,255,255,0.04)" },
  tile: { bg: "rgba(255,255,255,0.06)", border: "rgba(216,180,254,0.15)" },
  box: {
    bg: "linear-gradient(135deg,#ff75b8,#ec4899,#a855f7)",
    border: "rgba(251,207,232,0.4)",
    shadow: "0 20px 60px rgba(236,72,153,0.4)",
  },
  lid: {
    bg: "linear-gradient(135deg,#ff9acb,#f472b6,#c026d3)",
    border: "rgba(252,231,243,0.5)",
    shadow: "0 12px 30px rgba(236,72,153,0.5)",
  },
  halo: { outer: "rgba(236,72,153,0.3)", inner: "rgba(168,85,247,0.2)" },
  beam: "linear-gradient(to top, rgba(254,249,195,0.9), rgba(251,207,232,0.5), transparent)",
  button: {
    bg: "linear-gradient(90deg,#ec4899,#9333ea)",
    text: "#ffffff",
    border: "rgba(249,168,212,0.3)",
    shadow: "0 12px 30px rgba(236,72,153,0.25)",
  },
  deco: "rgba(249,168,212,0.4)",
  sparks: ["#fef08a", "#fbcfe8", "#e9d5ff"],
  flash: "#ffffff",
};

const SCRAPBOOK: Look = {
  frame: {
    backgroundColor: "#F5EBDD",
    backgroundImage: "radial-gradient(#B9A58F 0.7px, transparent 0.7px)",
    backgroundSize: "12px 12px",
  },
  ink: "#493C35",
  soft: "rgba(73,60,53,0.75)",
  accent: "#B8737A",
  glow: ["rgba(217,157,160,0.35)", "rgba(246,216,137,0.40)", "rgba(216,201,244,0.40)"],
  chip: { border: "rgba(184,115,122,0.3)", bg: "rgba(255,255,255,0.6)" },
  tile: { bg: "rgba(255,255,255,0.7)", border: "rgba(185,165,143,0.4)" },
  box: {
    bg: "linear-gradient(135deg,#f3b5b9,#d99da0,#c98287)",
    border: "rgba(255,255,255,0.55)",
    shadow: "0 20px 50px rgba(180,110,115,0.35)",
  },
  lid: {
    bg: "linear-gradient(135deg,#f8c9cc,#e8aeb1,#d4888d)",
    border: "rgba(255,255,255,0.6)",
    shadow: "0 12px 26px rgba(180,110,115,0.4)",
  },
  halo: { outer: "rgba(217,157,160,0.35)", inner: "rgba(246,216,137,0.35)" },
  beam: "linear-gradient(to top, rgba(251,191,36,0.55), rgba(244,194,196,0.4), transparent)",
  button: {
    bg: "#493C35",
    text: "#F5EBDD",
    border: "rgba(73,60,53,0.4)",
    shadow: "0 12px 26px rgba(73,60,53,0.25)",
  },
  deco: "rgba(184,115,122,0.45)",
  sparks: ["#d9a441", "#d99da0", "#b9a58f"],
  flash: "#fffaf0",
};

const LOOKS: Record<string, Look> = {
  midnight: MIDNIGHT,
  scrapbook: SCRAPBOOK,
};

/* ------------------------------------------------------------------ */
/*  SHARED LOOK: ribbon, timing, motion                                */
/* ------------------------------------------------------------------ */

// Satin ribbon look: dark edges, bright glossy centre (gold on every theme)
const SATIN_BAND =
  "bg-[linear-gradient(90deg,#a16207_0%,#eab308_18%,#fef9c3_42%,#facc15_62%,#ca8a04_85%,#92400e_100%)]";
const SATIN_LOOP =
  "bg-[linear-gradient(135deg,#fef08a_0%,#facc15_40%,#ca8a04_100%)]";
const SATIN_TAIL =
  "bg-[linear-gradient(90deg,#ca8a04_0%,#fde047_45%,#facc15_60%,#a16207_100%)]";

// Idle shake timing
const SHAKE_TIMES = [0, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 1];

// Opening sequence: shake hard for ~0.9s, then lid + bow fly off
const OPEN_DURATION = 2.4;
const OPEN_TIMES = [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.34, 0.375, 1];
const OPEN_TRANSITION = {
  duration: OPEN_DURATION,
  ease: "easeInOut" as const,
  times: OPEN_TIMES,
};
const GO_TO_NEXT_AFTER_MS = 3300;

// Responsive scaling: the layout is designed at DESIGN_W and scaled up
// (same layout, just bigger) when the screen is wider than that.
const DESIGN_W = 408; // content width the layout was designed at
const MAX_SCALE = 4; // safety cap for ultra-large screens
const MIN_SCALE = 0.3; // safety floor for tiny desktop windows
const DESKTOP_MIN = 768; // from this width up, the page fills the whole screen with no scrolling

const CONFETTI = ["💗", "🎉", "✨", "🎀", "🎂", "⭐", "💖"];

const DECORATIONS = [
  { icon: "✦", x: "10%", y: "20%" },
  { icon: "♡", x: "85%", y: "18%" },
  { icon: "✧", x: "80%", y: "75%" },
  { icon: "✦", x: "15%", y: "80%" },
  { icon: "✿", x: "50%", y: "12%" },
  { icon: "⋆", x: "30%", y: "65%" },
  { icon: "♡", x: "65%", y: "88%" },
];

/* ------------------------------------------------------------------ */
/*  EDITOR: words and the date                                         */
/* ------------------------------------------------------------------ */

function Editor({ content, onChange }: EditorProps<Content>) {
  const set = (patch: Partial<Content>) => onChange({ ...content, ...patch });

  return (
    <div className="space-y-6">
      <Field
        label="When should the gift open?"
        hint="They'll see a countdown until then. Leave it empty to let them open it right away."
      >
        <input
          type="datetime-local"
          className={inputClass}
          value={toInput(content.opensAt)}
          onChange={(e) => set({ opensAt: fromInput(e.target.value) })}
        />
      </Field>

      <details className="group rounded-2xl border border-[#EAE5DF] bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-[#514C46] [&::-webkit-details-marker]:hidden">
          <span>
            Change the wording{" "}
            <span className="font-normal text-[#A29A91]">(optional)</span>
          </span>
          <ChevronDown
            size={16}
            className="text-[#A29A91] transition group-open:rotate-180"
          />
        </summary>

        <div className="space-y-5 border-t border-[#EAE5DF] p-4">
          <p className="text-xs text-[#A29A91]">
            It already reads nicely. Change anything you like. Writing
            [their name] fills in their name for you.
          </p>

          <Field label="Small text at the top">
            <input
              className={inputClass}
              value={content.eyebrow}
              onChange={(e) => set({ eyebrow: e.target.value })}
            />
          </Field>

          <Field label="Main message">
            <textarea
              rows={2}
              className={`${inputClass} resize-none`}
              value={content.heading}
              onChange={(e) => set({ heading: e.target.value })}
            />
          </Field>

          <Field label="Message underneath">
            <textarea
              rows={3}
              className={`${inputClass} resize-none`}
              value={content.subtitle}
              onChange={(e) => set({ subtitle: e.target.value })}
            />
          </Field>

          <Field label="Above the countdown">
            <input
              className={inputClass}
              value={content.waitingLabel}
              onChange={(e) => set({ waitingLabel: e.target.value })}
            />
          </Field>

          <Field label="When the time comes: title">
            <input
              className={inputClass}
              value={content.readyTitle}
              onChange={(e) => set({ readyTitle: e.target.value })}
            />
          </Field>

          <Field label="When the time comes: message">
            <input
              className={inputClass}
              value={content.readyMessage}
              onChange={(e) => set({ readyMessage: e.target.value })}
            />
          </Field>

          <Field label="Bottom line">
            <input
              className={inputClass}
              value={content.footer}
              onChange={(e) => set({ footer: e.target.value })}
            />
          </Field>
        </div>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  VIEW                                                               */
/* ------------------------------------------------------------------ */

function View({ content, theme, meta, onNext, mode = "play" }: ViewProps<Content>) {
  const edit = mode === "edit";
  const look = LOOKS[theme.id] ?? MIDNIGHT;
  const t = (text: string) => fill(text, meta);

  const [now, setNow] = useState<number | null>(null);
  const [opening, setOpening] = useState(false);

  // Responsive scaling: measure the frame and scale the content to fit
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useEffect(() => {
    const frame = frameRef.current;
    const inner = innerRef.current;
    if (!frame || !inner) return;

    const measure = () => {
      const naturalH = inner.offsetHeight; // not affected by the transform
      const fitScreen = !edit && frame.clientWidth >= DESKTOP_MIN;
      let s = (frame.clientWidth - 40) / DESIGN_W; // 40 = px-5 on both sides
      let min = 1;
      if (fitScreen && naturalH > 0) {
        // Desktop: never taller than the screen, so no scrolling
        s = Math.min(s, (frame.clientHeight - 32) / naturalH);
        min = MIN_SCALE;
      }
      const next = {
        scale: Math.min(MAX_SCALE, Math.max(min, s)),
        height: naturalH,
      };
      setFit((p) =>
        p.scale === next.scale && p.height === next.height ? p : next,
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [edit]);

  const big = fit.scale !== 1;

  const target = content.opensAt ? new Date(content.opensAt).getTime() : NaN;
  const hasDate = Number.isFinite(target);

  // Latest values, readable from timers without restarting them
  const targetRef = useRef(target);
  const editRef = useRef(edit);
  const nextRef = useRef(onNext);
  const wasLocked = useRef(false);
  const previewOnly = useRef(false); // true = editor preview, don't move on
  useEffect(() => {
    targetRef.current = target;
    editRef.current = edit;
    nextRef.current = onNext;
  });

  // One clock for the whole page. If the timer hits zero while the page is
  // open, the gift opens by itself.
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const tick = setInterval(() => {
      const time = Date.now();
      setNow(time);

      const goal = targetRef.current;
      if (!editRef.current && Number.isFinite(goal)) {
        if (time < goal) {
          wasLocked.current = true;
        } else if (wasLocked.current) {
          wasLocked.current = false;
          previewOnly.current = false;
          setOpening(true);
        }
      }
    }, 1000);

    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, []);

  // After the opening animation, move on (or reset when previewing / no next page)
  useEffect(() => {
    if (!opening) return;
    const timeout = setTimeout(() => {
      if (previewOnly.current || !nextRef.current) setOpening(false);
      else nextRef.current();
    }, GO_TO_NEXT_AFTER_MS);
    return () => clearTimeout(timeout);
  }, [opening]);

  const remaining = hasDate && now !== null ? Math.max(0, target - now) : null;
  const unlocked = !hasDate || remaining === 0;
  const canOpen = unlocked && !opening;

  const startOpening = (preview = false) => {
    previewOnly.current = preview;
    setOpening(true);
  };

  const pad = (n: number | null) => (n === null ? "--" : String(n).padStart(2, "0"));
  const left = remaining ?? 0;
  const units = [
    { label: "DAYS", value: remaining === null ? null : Math.floor(left / 86400000) },
    { label: "HOURS", value: remaining === null ? null : Math.floor((left % 86400000) / 3600000) },
    { label: "MINS", value: remaining === null ? null : Math.floor((left % 3600000) / 60000) },
    { label: "SECS", value: remaining === null ? null : Math.floor((left % 60000) / 1000) },
  ];

  const headingLines = t(content.heading).split("\n");

  return (
    <div
      ref={frameRef}
      className={`relative flex w-full items-center justify-center overflow-hidden px-5 py-10 text-center ${
        edit
          ? "rounded-[2rem] shadow-2xl"
          : "min-h-[100dvh] md:fixed md:inset-0 md:py-4"
      }`}
      style={{ ...look.frame, color: look.ink }}
    >
      {/* Background glow (sized relative to the frame so it grows with the screen) */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[60%] min-w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px]"
        style={{ background: look.glow[0] }}
      />
      <div
        className="pointer-events-none absolute left-0 top-0 aspect-square w-[35%] min-w-[240px] rounded-full blur-[80px]"
        style={{ background: look.glow[1] }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 aspect-square w-[35%] min-w-[240px] rounded-full blur-[80px]"
        style={{ background: look.glow[2] }}
      />

      {/* Floating decorations */}
      {DECORATIONS.map((item, index) => (
        <motion.div
          key={index}
          className="pointer-events-none absolute z-0"
          style={{
            left: item.x,
            top: item.y,
            color: look.deco,
            fontSize: 24 * fit.scale,
          }}
          animate={{
            y: [0, -18, 0],
            rotate: [0, 10, -10, 0],
            opacity: [0.3, 0.8, 0.3],
          }}
          transition={{
            duration: 4 + index * 0.3,
            delay: index * 0.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {item.icon}
        </motion.div>
      ))}

      {/* Flash that covers the transition to the next page */}
      {opening && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-50"
          style={{ background: look.flash }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 1] }}
          transition={{
            duration: GO_TO_NEXT_AFTER_MS / 1000 - 0.1,
            times: [0, 0.72, 1],
            ease: "easeIn",
          }}
        />
      )}

      {/* Size wrapper: reserves the scaled space in the layout */}
      <div
        className="relative z-10"
        style={{
          width: big ? DESIGN_W * fit.scale : "100%",
          height: big ? fit.height * fit.scale : undefined,
        }}
      >
        {/* Content at its designed size, scaled up on bigger screens */}
        <div
          ref={innerRef}
          style={{
            width: big ? DESIGN_W : "100%",
            transform: big ? `scale(${fit.scale})` : undefined,
            transformOrigin: "top left",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Top label */}
            <div className="mb-6 flex justify-center">
              <span
                className="rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] backdrop-blur-md"
                style={{
                  borderColor: look.chip.border,
                  background: look.chip.bg,
                  color: look.accent,
                  boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
                }}
              >
                ✦ {t(content.eyebrow)} ✦
              </span>
            </div>

            {/* Heading */}
            <h1 className="break-words text-4xl font-extrabold leading-tight tracking-tight">
              {headingLines.map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
              <span className="ml-2" style={{ color: look.accent }}>
                ♡
              </span>
            </h1>

            <p
              className="mx-auto mt-5 max-w-xs text-sm leading-relaxed"
              style={{ color: look.soft }}
            >
              {t(content.subtitle)}
            </p>
          </motion.div>

          {/* Animated birthday present */}
          <motion.div
            className={`relative mx-auto my-12 flex h-56 w-64 items-center justify-center ${
              canOpen ? "cursor-pointer" : ""
            }`}
            animate={{ y: [0, -8, 0, 0, 0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            onClick={() => {
              if (canOpen) startOpening();
            }}
            role={canOpen ? "button" : undefined}
            tabIndex={canOpen ? 0 : undefined}
            aria-label={canOpen ? "Open your gift" : undefined}
            onKeyDown={(e) => {
              if (canOpen && (e.key === "Enter" || e.key === " ")) startOpening();
            }}
          >
            {/* Strong background glow */}
            <motion.div
              className="absolute inset-0 scale-75 rounded-full blur-[65px]"
              style={{ background: look.halo.outer }}
              animate={
                opening
                  ? { opacity: [0.4, 1, 1], scale: [0.75, 1.3, 1.8] }
                  : { opacity: [0.4, 0.8, 0.4], scale: [0.75, 0.9, 0.75] }
              }
              transition={
                opening
                  ? { duration: OPEN_DURATION, ease: "easeOut" }
                  : { duration: 2, repeat: Infinity, ease: "easeInOut" }
              }
            />

            <div
              className="absolute inset-5 rounded-full blur-[55px]"
              style={{ background: look.halo.inner }}
            />

            {/* Light beam shooting out of the box */}
            {opening && (
              <div
                className="pointer-events-none absolute inset-x-0 z-[5] flex justify-center"
                style={{ bottom: "calc(100% - 72px)" }}
              >
                <motion.div
                  className="h-96 w-44 origin-bottom blur-xl"
                  style={{ background: look.beam }}
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: [0, 1, 1.4], opacity: [0, 1, 0.9] }}
                  transition={{ duration: 1.6, delay: 0.9, ease: "easeOut" }}
                />
              </div>
            )}

            {/* Confetti bursting out */}
            {opening &&
              CONFETTI.concat(CONFETTI).map((emoji, i) => (
                <motion.span
                  key={i}
                  className="pointer-events-none absolute left-1/2 top-[80px] z-40 text-2xl"
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
                  animate={{
                    x: (i - 6.5) * 26 + ((i * 37) % 24) - 12,
                    y: -(150 + ((i * 53) % 170)),
                    opacity: [0, 1, 1, 0],
                    scale: [0.3, 1.3, 1],
                    rotate: (i % 2 === 0 ? 1 : -1) * (120 + i * 15),
                  }}
                  transition={{
                    duration: 1.8,
                    delay: 0.95 + (i % 6) * 0.07,
                    ease: "easeOut",
                  }}
                >
                  {emoji}
                </motion.span>
              ))}

            {/* Floating sparkles */}
            <motion.div
              className="absolute -left-2 top-8 z-30"
              style={{ color: look.sparks[0] }}
              animate={{ scale: [1, 1.4, 1], rotate: [0, 20, -20, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles size={30} />
            </motion.div>

            <motion.div
              className="absolute -right-3 top-16 z-30"
              style={{ color: look.sparks[1] }}
              animate={{ scale: [1, 1.3, 1], rotate: [0, -20, 20, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Star size={24} />
            </motion.div>

            <motion.div
              className="absolute bottom-4 left-3 z-30"
              style={{ color: look.sparks[2] }}
              animate={{ y: [0, -8, 0], rotate: [0, 15, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Star size={18} />
            </motion.div>

            {/* Gift box body */}
            <motion.div
              className="absolute bottom-5 z-10 h-36 w-48 overflow-hidden rounded-b-xl border"
              style={{
                background: look.box.bg,
                borderColor: look.box.border,
                boxShadow: look.box.shadow,
              }}
              animate={
                opening
                  ? {
                      x: [0, -5, 5, -6, 6, -5, 5, 0, 0],
                      rotate: [0, -2, 2, -3, 3, -2, 2, 0, 0],
                    }
                  : {
                      x: [0, 0, 0, -3, 3, -4, 4, -2, 2, 0],
                      rotate: [0, 0, 0, -1.5, 1.5, -2, 2, -1, 1, 0],
                    }
              }
              transition={
                opening
                  ? OPEN_TRANSITION
                  : {
                      duration: 3.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                      times: SHAKE_TIMES,
                    }
              }
            >
              {/* Satin ribbon band */}
              <div
                className={`absolute left-1/2 h-full w-9 -translate-x-1/2 border-x border-amber-700/50 shadow-[0_0_12px_rgba(0,0,0,0.25)] ${SATIN_BAND}`}
              >
                <div className="absolute left-[38%] h-full w-[2px] bg-white/60 blur-[0.5px]" />
                <div className="absolute top-0 h-5 w-full bg-gradient-to-b from-black/30 to-transparent" />
              </div>

              {/* Gift decoration */}
              <div className="absolute bottom-5 left-1/2 z-20 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-white/40 bg-white/20 shadow-lg backdrop-blur-sm">
                <Gift size={23} className="text-white" />
              </div>

              {/* Shine */}
              <div className="absolute left-0 top-0 h-full w-1/3 bg-gradient-to-r from-white/20 to-transparent" />

              {/* Light spilling from inside once the lid is off */}
              {opening && (
                <motion.div
                  className="absolute inset-x-0 top-0 z-30 h-16 bg-gradient-to-b from-yellow-100 via-yellow-100/60 to-transparent"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 1 }}
                />
              )}
            </motion.div>

            {/* Gift lid */}
            <motion.div
              className="absolute top-[55px] z-20 h-12 w-56 overflow-hidden rounded-lg border"
              style={{
                background: look.lid.bg,
                borderColor: look.lid.border,
                boxShadow: look.lid.shadow,
              }}
              animate={
                opening
                  ? {
                      y: [0, -2, 2, -3, 3, -2, 2, 0, -240],
                      x: [0, 0, 0, 0, 0, 0, 0, 0, 80],
                      rotate: [0, -3, 3, -4, 4, -3, 3, 0, 40],
                      opacity: [1, 1, 1, 1, 1, 1, 1, 1, 0],
                    }
                  : {
                      y: [0, 0, 0, -2, 2, -3, 3, -2, 2, 0],
                      rotate: [0, 0, 0, -2, 2, -2.5, 2.5, -1.5, 1.5, 0],
                    }
              }
              transition={
                opening
                  ? OPEN_TRANSITION
                  : {
                      duration: 3.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                      times: SHAKE_TIMES,
                    }
              }
            >
              {/* Lid ribbon band */}
              <div
                className={`absolute left-1/2 h-full w-9 -translate-x-1/2 border-x border-amber-700/50 ${SATIN_BAND}`}
              >
                <div className="absolute left-[38%] h-full w-[2px] bg-white/60 blur-[0.5px]" />
              </div>

              {/* Soft top highlight */}
              <div className="absolute left-0 top-0 h-1/3 w-full bg-gradient-to-b from-white/25 to-transparent" />
            </motion.div>

            {/* Gift bow */}
            <div className="pointer-events-none absolute inset-x-0 top-[6px] z-30 flex justify-center">
              <motion.div
                className="relative h-24 w-32"
                style={{ transformOrigin: "50% 45%" }}
                animate={
                  opening
                    ? {
                        y: [0, -3, 3, -4, 4, -3, 3, 0, -280],
                        x: [0, 0, 0, 0, 0, 0, 0, 0, -90],
                        rotate: [0, -5, 5, -6, 6, -5, 5, 0, -55],
                        opacity: [1, 1, 1, 1, 1, 1, 1, 1, 0],
                      }
                    : {
                        rotate: [0, 0, 0, -4, 5, -6, 5, -3, 2, 0],
                        y: [0, 0, 0, -3, 2, -4, 3, -2, 1, 0],
                      }
                }
                transition={
                  opening
                    ? OPEN_TRANSITION
                    : {
                        duration: 3.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                        times: SHAKE_TIMES,
                      }
                }
              >
                {/* Ribbon tails */}
                <div
                  className={`absolute left-1/2 top-[40px] -ml-[13px] h-[58px] w-[26px] origin-top rotate-[20deg] border-x border-amber-700/40 shadow-md ${SATIN_TAIL}`}
                  style={{
                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
                  }}
                />
                <div
                  className={`absolute left-1/2 top-[40px] -ml-[13px] h-[58px] w-[26px] origin-top -rotate-[20deg] border-x border-amber-700/40 shadow-md ${SATIN_TAIL}`}
                  style={{
                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
                  }}
                />

                {/* Left loop */}
                <div
                  className={`absolute left-[2px] top-[6px] h-[46px] w-[58px] -rotate-[18deg] rounded-[60%_40%_55%_45%/70%_60%_40%_30%] border border-amber-700/50 shadow-lg ${SATIN_LOOP}`}
                >
                  <div className="absolute inset-[9px] right-[14px] rounded-[60%_40%_55%_45%/70%_60%_40%_30%] bg-gradient-to-br from-amber-700 via-amber-600 to-amber-800 shadow-inner" />
                </div>

                {/* Right loop */}
                <div
                  className={`absolute right-[2px] top-[6px] h-[46px] w-[58px] rotate-[18deg] rounded-[40%_60%_45%_55%/60%_70%_30%_40%] border border-amber-700/50 shadow-lg ${SATIN_LOOP}`}
                >
                  <div className="absolute inset-[9px] left-[14px] rounded-[40%_60%_45%_55%/60%_70%_30%_40%] bg-gradient-to-bl from-amber-700 via-amber-600 to-amber-800 shadow-inner" />
                </div>

                {/* Knot */}
                <div className="absolute left-1/2 top-[26px] -ml-[15px] h-[28px] w-[30px] rounded-[10px] border border-amber-800/60 bg-[linear-gradient(135deg,#fef08a_0%,#facc15_45%,#b45309_100%)] shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
                  <div className="absolute left-[7px] top-[3px] h-[6px] w-[10px] rounded-full bg-white/60 blur-[1px]" />
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Countdown / unlocked state */}
          {opening ? (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm font-bold tracking-[0.3em]"
              style={{ color: look.accent }}
            >
              ✦ OPENING YOUR GIFT ✦
            </motion.p>
          ) : !unlocked ? (
            <>
              <p
                className="mb-5 text-xs font-bold uppercase tracking-[0.25em]"
                style={{ color: look.accent }}
              >
                {t(content.waitingLabel)}
              </p>

              <div className="mx-auto grid max-w-sm grid-cols-4 gap-2">
                {units.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border px-1 py-4 backdrop-blur-md"
                    style={{
                      background: look.tile.bg,
                      borderColor: look.tile.border,
                      boxShadow: "0 10px 25px rgba(0,0,0,0.12)",
                    }}
                  >
                    <div className="text-3xl font-extrabold tabular-nums">
                      {pad(item.value)}
                    </div>
                    <div
                      className="mt-2 text-[9px] font-bold tracking-widest"
                      style={{ color: look.accent }}
                    >
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>

              {hasDate && now !== null && (
                <div
                  className="mt-7 inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium"
                  style={{
                    borderColor: look.chip.border,
                    background: look.chip.bg,
                    color: look.soft,
                  }}
                >
                  <Lock size={14} style={{ color: look.accent }} />
                  {new Date(target).toLocaleString(undefined, {
                    month: "long",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </div>
              )}

              {edit && (
                <button
                  type="button"
                  onClick={() => startOpening(true)}
                  className="mt-4 rounded-full border px-4 py-2 text-[11px] font-semibold transition hover:bg-black/5"
                  style={{ borderColor: look.chip.border, color: look.soft }}
                >
                  ▶ Preview the opening (editor only)
                </button>
              )}
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl font-extrabold">{t(content.readyTitle)}</h2>

              <p className="mt-3 text-sm" style={{ color: look.soft }}>
                {t(content.readyMessage)}
              </p>

              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => startOpening()}
                className="mx-auto mt-7 flex items-center gap-3 rounded-full border px-8 py-4 font-bold"
                style={{
                  background: look.button.bg,
                  color: look.button.text,
                  borderColor: look.button.border,
                  boxShadow: look.button.shadow,
                }}
              >
                <Gift size={20} />
                Open Your Gift
                <Heart size={17} fill="currentColor" />
              </motion.button>

              {edit && !hasDate && (
                <p className="mt-4 text-[11px]" style={{ color: look.soft }}>
                  No date set, so it opens right away. Add one to start the countdown.
                </p>
              )}
            </motion.div>
          )}

          {/* Footer */}
          <p
            className="mt-9 text-[10px] font-medium uppercase tracking-[0.25em]"
            style={{ color: look.ink, opacity: 0.5 }}
          >
            {t(content.footer)}
          </p>
        </div>
      </div>
    </div>
  );
}

export const countdownPage = definePage<Content>({
  type: "countdown",
  label: "Countdown",
  description: "A shaking gift that opens when the clock hits zero.",
  icon: Clock3,
  defaultContent: () => ({
    opensAt: "",
    eyebrow: "A special surprise awaits",
    heading: "Hey,\n[their name].",
    subtitle:
      "Something special is waiting for you. But good things are worth the wait...",
    waitingLabel: "The surprise begins in",
    readyTitle: "It's finally time! 🎉",
    readyMessage: "Your gift is ready. Tap it to open!",
    footer: "Made with ♡ just for you",
  }),
  Editor,
  View,
});