"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp, BarChart3, Heart, Plus, Trash2, X } from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import {
  definePage,
  fill,
  uid,
  type EditorProps,
  type ViewProps,
} from "@/lib/experience";
import { Field, PhotoField, inputClass } from "../ui";

const font = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

/* ------------------------------------------------------------------ */
/*  FIXED LOOK: pastel tribal. Users only change words and photos.     */
/* ------------------------------------------------------------------ */

const INK = "#2a1f3d";
const C = {
  cream: "#fbf0dc",
  clay: "#f1a58f",
  sun: "#f6d889",
  jade: "#9fd8c6",
  sky: "#a9b6f0",
  rose: "#f5b5c9",
};
const ROW_COLORS = [C.cream, C.sun, C.rose, C.jade, C.clay];
const CONFETTI_COLORS = [C.cream, C.sun, C.sky, C.jade, INK];

type BandKind = "zigzag" | "triangles" | "diamonds";
type StyleSpec = {
  bg: string;
  accent: string;
  alt: string;
  band: BandKind;
  side: "R" | "L";
};

// Slide 1 gets style 1, slide 2 gets style 2... and it loops.
const STYLES: StyleSpec[] = [
  { bg: C.clay, accent: C.sun, alt: C.rose, band: "triangles", side: "R" },
  { bg: C.sun, accent: C.rose, alt: C.jade, band: "zigzag", side: "L" },
  { bg: C.jade, accent: C.sun, alt: C.sky, band: "diamonds", side: "R" },
  { bg: C.sky, accent: C.sun, alt: C.rose, band: "zigzag", side: "R" },
  { bg: C.rose, accent: C.sun, alt: C.jade, band: "triangles", side: "L" },
  { bg: C.cream, accent: C.clay, alt: C.jade, band: "diamonds", side: "R" },
  { bg: C.jade, accent: C.cream, alt: C.sun, band: "zigzag", side: "L" },
  { bg: C.clay, accent: C.sun, alt: C.sky, band: "triangles", side: "R" },
];

// Full class strings so Tailwind can see them
const MEDALS = {
  large: {
    R: "-right-[22cqw] -top-[8cqw] w-[72cqw]",
    L: "-left-[24cqw] top-[4cqw] w-[72cqw]",
  },
  small: {
    R: "-right-[14cqw] -top-[12cqw] w-[46cqw]",
    L: "-left-[16cqw] -top-[10cqw] w-[50cqw]",
  },
};

const SLIDE_DURATION = 5.5; // seconds per slide

// Sizes scale with the phone frame: width-based, capped by height on short frames.
const q = (w: number) => `min(${w.toFixed(2)}cqw, ${(w * 0.55).toFixed(2)}cqh)`;

// Cream fill + ink outline + ink hard shadow: readable on any pastel.
const outlined = {
  color: C.cream,
  WebkitTextStroke: `0.045em ${INK}`,
  paintOrder: "stroke fill",
  textShadow: `0.06em 0.06em 0 ${INK}`,
} as CSSProperties;

/* ------------------------------------------------------------------ */
/*  CONTENT                                                            */
/* ------------------------------------------------------------------ */

type SlideKind =
  | "intro"
  | "word"
  | "number"
  | "list"
  | "photo"
  | "letter"
  | "finale";

type Slide = {
  id: string;
  kind: SlideKind;
  eyebrow: string;
  title: string;
  big: string;
  subtitle: string;
  number: number;
  suffix: string;
  items: string[];
  message: string;
  photo: string[];
  button: string;
};

type Content = {
  slides: Slide[];
  focus: number; // which slide the editor preview shows
};

const KINDS: { kind: SlideKind; label: string }[] = [
  { kind: "intro", label: "Title slide" },
  { kind: "word", label: "One big word" },
  { kind: "number", label: "A big number" },
  { kind: "list", label: "A list" },
  { kind: "photo", label: "A photo" },
  { kind: "letter", label: "A note" },
  { kind: "finale", label: "Closing slide" },
];

const kindLabel = (kind: SlideKind) =>
  KINDS.find((k) => k.kind === kind)?.label ?? kind;

const DEFAULTS: Record<SlideKind, Partial<Slide>> = {
  intro: {
    eyebrow: "Your birthday recap",
    title: "Your year, wrapped.",
    subtitle: "Tap to see how amazing you've been ♡",
  },
  word: {
    eyebrow: "This year you were",
    big: "Unstoppable",
    subtitle: "I'm so proud of everything you've grown through and achieved.",
  },
  number: {
    eyebrow: "You spent",
    number: 100,
    suffix: " days",
    subtitle: "doing something wonderful.",
  },
  list: {
    eyebrow: "On your birthday, remember",
    title: "3 things I adore about you",
    items: ["Your kindness", "Your laugh", "Your big heart"],
  },
  photo: {
    eyebrow: "A favorite memory",
    title: "Remember this?",
    subtitle: "I think about this one a lot.",
  },
  letter: {
    eyebrow: "A little note",
    title: "Just so you know…",
    message: "Happy Birthday, [their name]!",
  },
  finale: {
    eyebrow: "That's a wrap",
    title: "Happy Birthday!",
    subtitle: "More surprises are waiting for you...",
    button: "See what's next",
  },
};

const newSlide = (kind: SlideKind, overrides: Partial<Slide> = {}): Slide => ({
  id: uid(),
  kind,
  eyebrow: "",
  title: "",
  big: "",
  subtitle: "",
  number: 0,
  suffix: "",
  items: [],
  message: "",
  photo: [],
  button: "",
  ...DEFAULTS[kind],
  ...overrides,
});

const defaultSlides = (): Slide[] => [
  newSlide("intro"),
  newSlide("word"),
  newSlide("number", { number: 9496 }),
  newSlide("list", {
    title: "5 things I adore about you",
    items: [
      "Your kindness and genuine heart",
      "The warmth you bring into every room",
      "Your contagious laugh",
      "The way you care so deeply for others",
      "How you never give up",
    ],
  }),
  newSlide("number", {
    eyebrow: "Times you made me smile",
    number: 9999,
    suffix: "+",
    subtitle: "And I can't wait for countless more in your new year.",
  }),
  newSlide("word", {
    eyebrow: "My birthday wish for you",
    big: "Endless Happiness",
    subtitle:
      "May this next chapter bring you peace, joy, and everything you've been praying for.",
  }),
  newSlide("letter"),
  newSlide("finale"),
];

/* ------------------------------------------------------------------ */
/*  TRIBAL PIECES                                                      */
/* ------------------------------------------------------------------ */

/** A repeating tribal pattern strip along the bottom edge. */
function Band({ kind, color }: { kind: BandKind; color: string }) {
  const id = "band" + useId().replace(/:/g, "");
  const defs = {
    zigzag: {
      w: 26,
      h: 16,
      node: (
        <path
          d="M0 12 L6.5 4 L13 12 L19.5 4 L26 12"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ),
    },
    triangles: {
      w: 28,
      h: 18,
      node: <path d="M0 18 L14 2 L28 18Z" fill={color} />,
    },
    diamonds: {
      w: 24,
      h: 24,
      node: <path d="M12 3 L21 12 L12 21 L3 12Z" fill={color} />,
    },
  }[kind];
  const scale = 1.5;

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 w-full"
      height={defs.h * scale}
    >
      <defs>
        <pattern
          id={id}
          width={defs.w}
          height={defs.h}
          patternUnits="userSpaceOnUse"
          patternTransform={`scale(${scale})`}
        >
          {defs.node}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Big nested-diamond medallion that slowly turns. */
function Medallion({
  a,
  b,
  className = "",
}: {
  a: string;
  b: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const layers = [
    { s: 128, r: 45, f: a },
    { s: 128, r: 0, f: b },
    { s: 86, r: 45, f: C.cream },
    { s: 86, r: 0, f: a },
    { s: 44, r: 45, f: INK },
  ];
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 200 200"
      className={`pointer-events-none absolute ${className}`}
      animate={reduce ? undefined : { rotate: 360 }}
      transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
    >
      {layers.map((l, i) => (
        <rect
          key={i}
          x={100 - l.s / 2}
          y={100 - l.s / 2}
          width={l.s}
          height={l.s}
          fill={l.f}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
          transform={`rotate(${l.r} 100 100)`}
        />
      ))}
      {Array.from({ length: 16 }).map((_, i) => (
        <path
          key={i}
          d="M100 2 L94 13 L106 13Z"
          fill={INK}
          transform={`rotate(${(i / 16) * 360} 100 100)`}
        />
      ))}
    </motion.svg>
  );
}

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 1800;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(to * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to]);

  return (
    <>
      {value.toLocaleString("en-US")}
      {suffix}
    </>
  );
}

/** Chunky stacked headline: one word per line, springs up in sequence. */
function Stack({ text, accent }: { text: string; accent: string }) {
  const lines = text.split(" ");
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const size = Math.min(23, 86 / (0.62 * longest));

  return (
    <h2
      className="font-extrabold leading-[0.92] tracking-[-0.04em]"
      style={{
        fontSize: q(size),
        color: INK,
        textShadow: `0.05em 0.05em 0 ${accent}`,
      }}
    >
      {lines.map((l, i) => (
        <motion.span
          key={i}
          className="block"
          initial={{ opacity: 0, y: 70, rotate: 3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 140,
            damping: 16,
            delay: 0.25 + i * 0.12,
          }}
        >
          {l}
        </motion.span>
      ))}
    </h2>
  );
}

function SlideContent({
  slide,
  accent,
  t,
  onNext,
}: {
  slide: Slide;
  accent: string;
  t: (text: string) => string;
  onNext?: () => void;
}) {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: "easeOut" as const },
  });

  const sub = "mt-[3cqh] font-semibold leading-snug";
  const subStyle = { fontSize: "min(4.6cqw, 2.7cqh)" };
  const heading = (delay = 0.25) => (
    <motion.h2
      {...rise(delay)}
      className="mb-[2cqh] font-extrabold leading-[0.95] tracking-[-0.03em]"
      style={{ fontSize: q(9.5), textShadow: `0.05em 0.05em 0 ${accent}` }}
    >
      {t(slide.title)}
    </motion.h2>
  );

  return (
    <div
      className="relative z-10 flex h-full flex-col justify-end pt-16 text-left"
      style={{
        color: INK,
        paddingInline: "7cqw",
        paddingBottom: "max(9cqh, 3.4rem)",
      }}
    >
      {slide.eyebrow && (
        <motion.p
          {...rise(0.1)}
          className="mb-[1.2cqh] font-bold"
          style={{ fontSize: "min(4.6cqw, 2.7cqh)" }}
        >
          {t(slide.eyebrow)}
        </motion.p>
      )}

      {(slide.kind === "intro" || slide.kind === "finale") && (
        <>
          <Stack text={t(slide.title)} accent={accent} />
          {slide.subtitle && (
            <motion.p {...rise(0.9)} className={sub} style={subStyle}>
              {t(slide.subtitle)}
            </motion.p>
          )}
        </>
      )}

      {slide.kind === "finale" && slide.button.trim() && (
        <motion.button
          {...rise(1.3)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          onClick={onNext}
          className="relative z-30 mt-8 flex w-fit items-center gap-3 rounded-full px-8 py-4 font-extrabold"
          style={{
            background: INK,
            color: C.cream,
            boxShadow: `5px 5px 0 ${C.sun}`,
          }}
        >
          {t(slide.button)}
          <Heart size={18} fill="currentColor" />
        </motion.button>
      )}

      {slide.kind === "word" && (
        <>
          <Stack text={t(slide.big)} accent={accent} />
          {slide.subtitle && (
            <motion.p {...rise(0.9)} className={sub} style={subStyle}>
              {t(slide.subtitle)}
            </motion.p>
          )}
        </>
      )}

      {slide.kind === "number" &&
        (() => {
          const suffix = slide.suffix;
          const trailingWord = /^\s*[a-z]/i.test(suffix);
          const inline = trailingWord ? "" : suffix;
          const len = slide.number.toLocaleString("en-US").length + inline.length;
          return (
            <>
              <motion.h2
                {...rise(0.3)}
                className="font-extrabold leading-[0.95] tracking-[-0.04em] tabular-nums"
                style={{
                  ...outlined,
                  fontSize: q(Math.min(24, 86 / (0.64 * len))),
                }}
              >
                <CountUp to={slide.number} suffix={inline} />
              </motion.h2>
              {trailingWord && (
                <motion.p
                  {...rise(0.5)}
                  className="font-extrabold leading-none tracking-[-0.03em]"
                  style={{ ...outlined, fontSize: q(13) }}
                >
                  {suffix.trim()}
                </motion.p>
              )}
              {slide.subtitle && (
                <motion.p {...rise(0.9)} className={sub} style={subStyle}>
                  {t(slide.subtitle)}
                </motion.p>
              )}
            </>
          );
        })()}

      {slide.kind === "list" && (
        <>
          {heading()}
          <ol className="flex flex-col" style={{ gap: "min(2.2cqw, 1.3cqh)" }}>
            {slide.items.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -40, rotate: -2 }}
                animate={{ opacity: 1, x: 0, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 140,
                  damping: 16,
                  delay: 0.5 + i * 0.3,
                }}
                className="flex items-center rounded-2xl"
                style={{
                  gap: "3.5cqw",
                  padding: "min(2.4cqw, 1.4cqh) 3.6cqw",
                  background: ROW_COLORS[i % ROW_COLORS.length],
                  border: `2.5px solid ${INK}`,
                  boxShadow: `4px 4px 0 ${INK}`,
                }}
              >
                <span
                  className="font-extrabold leading-none"
                  style={{ fontSize: "min(6.5cqw, 3.6cqh)", width: "1.1em" }}
                >
                  {i + 1}
                </span>
                <span
                  className="font-bold leading-tight"
                  style={{ fontSize: "min(3.9cqw, 2.2cqh)" }}
                >
                  {t(item)}
                </span>
              </motion.li>
            ))}
          </ol>
        </>
      )}

      {slide.kind === "photo" && (
        <>
          {heading()}
          <motion.div
            initial={{ opacity: 0, y: 40, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.6 }}
            className="relative overflow-hidden rounded-3xl"
            style={{
              padding: "3cqw",
              background: C.cream,
              border: `3px solid ${INK}`,
              boxShadow: `8px 8px 0 ${INK}`,
            }}
          >
            {slide.photo[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slide.photo[0]}
                alt=""
                className="w-full rounded-2xl object-cover"
                style={{ aspectRatio: "4 / 3" }}
              />
            ) : (
              <div
                className="flex w-full items-center justify-center rounded-2xl font-bold"
                style={{
                  aspectRatio: "4 / 3",
                  background: C.sun,
                  fontSize: "min(4cqw, 2.3cqh)",
                }}
              >
                Add a photo
              </div>
            )}
            {slide.subtitle && (
              <p
                className="mt-[2cqw] font-bold leading-snug"
                style={{ fontSize: "min(4cqw, 2.3cqh)" }}
              >
                {t(slide.subtitle)}
              </p>
            )}
          </motion.div>
        </>
      )}

      {slide.kind === "letter" && (
        <>
          {heading()}
          <motion.div
            initial={{ opacity: 0, y: 40, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.7 }}
            className="relative overflow-hidden rounded-3xl"
            style={{
              padding: "min(11cqw, 6cqh) 6cqw 6cqw",
              background: C.cream,
              border: `3px solid ${INK}`,
              boxShadow: `8px 8px 0 ${INK}`,
            }}
          >
            <svg aria-hidden className="absolute inset-x-0 top-0" width="100%" height="24">
              <defs>
                <pattern
                  id="letter-zig"
                  width="26"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M0 12 L6.5 4 L13 12 L19.5 4 L26 12"
                    fill="none"
                    stroke={C.clay}
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#letter-zig)" />
            </svg>
            <p
              className="whitespace-pre-wrap font-extrabold leading-tight tracking-[-0.02em]"
              style={{ fontSize: "min(7cqw, 4cqh)" }}
            >
              {t(slide.message)}
            </p>
            <Heart className="mt-5" size={34} fill={C.clay} stroke={INK} strokeWidth={2.5} />
          </motion.div>
        </>
      )}
    </div>
  );
}

/** Story progress bars. Fills over SLIDE_DURATION and freezes while paused. */
function Progress({
  count,
  index,
  paused,
  onDone,
}: {
  count: number;
  index: number;
  paused: boolean;
  onDone: () => void;
}) {
  // Rendered with key={index}, so it starts empty on every new slide.
  const [p, setP] = useState(0);
  const value = useRef(0);
  const done = useRef(onDone);
  const isLast = index === count - 1;

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (paused || isLast) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      value.current += Math.min((now - prev) / 1000, 0.1) / SLIDE_DURATION;
      prev = now;
      if (value.current >= 1) {
        done.current();
        return;
      }
      setP(value.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, isLast]);

  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-[4px] flex-1 overflow-hidden rounded-full bg-[#2a1f3d]/25"
        >
          <div
            className="h-full bg-[#2a1f3d]"
            style={{
              width:
                i < index || (i === index && isLast)
                  ? "100%"
                  : i === index
                  ? `${p * 100}%`
                  : "0%",
            }}
          />
        </div>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  VIEW                                                               */
/* ------------------------------------------------------------------ */

function View({ content, meta, onNext, mode = "play" }: ViewProps<Content>) {
  const edit = mode === "edit";
  const slides = content.slides;
  const last = Math.max(0, slides.length - 1);

  const [playIndex, setPlayIndex] = useState(0);
  const index = Math.min(edit ? Math.max(0, content.focus) : playIndex, last);
  const slide = slides[index];
  const isLast = index === last;

  const next = useCallback(
    () => setPlayIndex((i) => Math.min(i + 1, last)),
    [last]
  );
  const prev = () => setPlayIndex((i) => Math.max(i - 1, 0));

  // Press and hold anywhere to pause (like stories). A quick tap still goes next/back.
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  const pressStart = () => {
    held.current = false;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 180);
  };
  const pressEnd = (action?: () => void) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      setPaused(false); // released after a hold: just resume
    } else {
      action?.(); // short tap
    }
  };
  const zone = (action: () => void) => ({
    onPointerDown: pressStart,
    onPointerUp: () => pressEnd(action),
    onPointerLeave: () => pressEnd(),
    onPointerCancel: () => pressEnd(),
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) action(); // keyboard activation
    },
  });

  const frame: CSSProperties = {
    width: "min(24rem, 100%, calc((100dvh - 150px) * 0.5625))",
    aspectRatio: "9 / 16",
    containerType: "size",
  };

  if (!slide) {
    return (
      <div
        className={`${font.className} relative mx-auto flex items-center justify-center rounded-[2rem] bg-[#fbf0dc] text-sm font-bold`}
        style={{ ...frame, color: INK }}
      >
        Add a slide to begin
      </div>
    );
  }

  const style = STYLES[index % STYLES.length];
  const size =
    slide.kind === "list" || slide.kind === "letter" || slide.kind === "photo"
      ? "small"
      : "large";
  const frozen = paused || edit;
  const t = (text: string) => fill(text, meta);

  return (
    <div
      className={`${font.className} relative mx-auto overflow-hidden rounded-[2rem] bg-black shadow-2xl`}
      style={frame}
    >
      <AnimatePresence>
        <motion.div
          key={`${slide.id}-${index}`}
          className="absolute inset-0"
          style={{ background: style.bg }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        >
          <Medallion
            a={style.accent}
            b={style.alt}
            className={MEDALS[size][style.side]}
          />
          <Band kind={style.band} color={INK} />

          {/* Tribal confetti on the finale */}
          {slide.kind === "finale" &&
            Array.from({ length: 18 }).map((_, i) => {
              const shape = i % 3; // 0 diamond, 1 triangle, 2 dot
              const s = 14 + (i % 4) * 4;
              return (
                <motion.span
                  key={i}
                  className="pointer-events-none absolute z-20"
                  style={{
                    left: `${(i * 53) % 100}%`,
                    width: s,
                    height: s,
                    background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    clipPath:
                      shape === 1 ? "polygon(50% 0, 100% 100%, 0 100%)" : undefined,
                    borderRadius: shape === 2 ? "9999px" : undefined,
                  }}
                  initial={{ top: "-10%", opacity: 0 }}
                  animate={{
                    top: ["-10%", "110%"],
                    opacity: [0, 1, 1, 0],
                    rotate: shape === 0 ? [45, 225, 405] : [0, 180, 360],
                  }}
                  transition={{
                    duration: 3 + (i % 5) * 0.5,
                    delay: (i % 8) * 0.25,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />
              );
            })}

          <SlideContent slide={slide} accent={style.accent} t={t} onNext={onNext} />
        </motion.div>
      </AnimatePresence>

      {/* Tap zones: left = back, right = next (off while editing) */}
      {!edit && (
        <>
          <button
            aria-label="Previous"
            {...zone(prev)}
            className="absolute bottom-0 left-0 top-16 z-20 w-1/3 select-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]"
            style={{ touchAction: "manipulation" }}
          />
          <button
            aria-label="Next"
            {...zone(next)}
            disabled={isLast}
            className="absolute bottom-0 right-0 top-16 z-20 w-2/3 select-none disabled:pointer-events-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]"
            style={{ touchAction: "manipulation" }}
          />
        </>
      )}

      {/* Progress bars (hide while holding, like stories) */}
      <div
        className="absolute inset-x-0 top-0 z-30 flex gap-1 px-4 pt-4 transition-opacity duration-200"
        style={{ opacity: paused ? 0 : 1 }}
      >
        <Progress
          key={index}
          count={slides.length}
          index={index}
          paused={frozen}
          onDone={next}
        />
      </div>

      {/* Skip to the next page */}
      {!edit && !isLast && onNext && (
        <button
          onClick={onNext}
          className="absolute right-4 top-9 z-30 rounded-full bg-[#2a1f3d]/10 px-3 py-1 text-xs font-bold text-[#2a1f3d] transition hover:bg-[#2a1f3d]/20"
          style={{ opacity: paused ? 0 : 1, pointerEvents: paused ? "none" : "auto" }}
        >
          Skip
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  EDITOR: words and photos only                                      */
/* ------------------------------------------------------------------ */

function Text({
  label,
  value,
  onChange,
  multiline,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {multiline ? (
        <textarea
          rows={4}
          className={`${inputClass} resize-none`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={inputClass}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

function SlideFields({
  slide,
  onChange,
}: {
  slide: Slide;
  onChange: (patch: Partial<Slide>) => void;
}) {
  const eyebrow = (
    <Text
      label="Small text above"
      value={slide.eyebrow}
      onChange={(eyebrow) => onChange({ eyebrow })}
    />
  );
  const subtitle = (label: string) => (
    <Text
      label={label}
      value={slide.subtitle}
      multiline
      onChange={(subtitle) => onChange({ subtitle })}
    />
  );
  const title = (label: string) => (
    <Text label={label} value={slide.title} onChange={(title) => onChange({ title })} />
  );

  switch (slide.kind) {
    case "intro":
      return (
        <>
          {eyebrow}
          {title("Title")}
          {subtitle("Text below")}
        </>
      );

    case "word":
      return (
        <>
          {eyebrow}
          <Text
            label="Your word or phrase"
            value={slide.big}
            onChange={(big) => onChange({ big })}
            hint="Longer phrases stack on separate lines."
          />
          {subtitle("Text below")}
        </>
      );

    case "number":
      return (
        <>
          {eyebrow}
          <Field label="Big number">
            <input
              type="number"
              min={0}
              className={inputClass}
              value={slide.number}
              onChange={(e) =>
                onChange({ number: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </Field>
          <Text
            label="Add a word or symbol after it (optional)"
            value={slide.suffix}
            onChange={(suffix) => onChange({ suffix })}
            hint="For example: days, times, or +"
          />
          {subtitle("Text below")}
        </>
      );

    case "list":
      return (
        <>
          {eyebrow}
          {title("List title")}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#514C46]">Your list (up to 5)</p>
            {slide.items.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  className={inputClass}
                  value={item}
                  onChange={(e) =>
                    onChange({
                      items: slide.items.map((x, k) => (k === i ? e.target.value : x)),
                    })
                  }
                />
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() =>
                    onChange({ items: slide.items.filter((_, k) => k !== i) })
                  }
                  className="shrink-0 rounded-full p-2 text-[#A29A91] hover:bg-[#F4F0EB]"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            {slide.items.length < 5 && (
              <button
                type="button"
                onClick={() => onChange({ items: [...slide.items, ""] })}
                className="flex items-center gap-2 text-sm font-medium text-[#925F61]"
              >
                <Plus size={15} /> Add an item
              </button>
            )}
          </div>
        </>
      );

    case "photo":
      return (
        <>
          {eyebrow}
          {title("Title")}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#514C46]">Photo</p>
            <PhotoField
              photos={slide.photo}
              onChange={(photo) => onChange({ photo })}
            />
          </div>
          <Text
            label="Caption (optional)"
            value={slide.subtitle}
            onChange={(subtitle) => onChange({ subtitle })}
          />
        </>
      );

    case "letter":
      return (
        <>
          {eyebrow}
          {title("Title")}
          <Text
            label="Your note"
            value={slide.message}
            multiline
            onChange={(message) => onChange({ message })}
            hint="Writing [their name] or [your name] fills in the real names for you."
          />
        </>
      );

    case "finale":
      return (
        <>
          {eyebrow}
          {title("Title")}
          {subtitle("Text below")}
          <Text
            label="Button text"
            value={slide.button}
            onChange={(button) => onChange({ button })}
            hint="The button takes them to the next page. Leave it empty to hide it."
          />
        </>
      );
  }
}

function Editor({ content, onChange }: EditorProps<Content>) {
  const { slides } = content;
  const focus = Math.min(Math.max(0, content.focus), Math.max(0, slides.length - 1));

  const update = (next: Slide[], nextFocus: number) =>
    onChange({
      slides: next,
      focus: Math.max(0, Math.min(nextFocus, next.length - 1)),
    });

  const patch = (id: string, p: Partial<Slide>) =>
    update(
      slides.map((s) => (s.id === id ? { ...s, ...p } : s)),
      focus
    );

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    update(next, j);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-[#A29A91]">
        Tap a slide to change it. You'll see it in the preview.
      </p>

      {slides.map((s, i) => {
        const open = i === focus;
        const summary = s.title || s.big || s.eyebrow || "Empty slide";

        return (
          <div
            key={s.id}
            className={`rounded-2xl border ${
              open ? "border-[#C58D8D] bg-[#FAF2F0]" : "border-[#EAE5DF] bg-white"
            }`}
          >
            <div className="flex items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => onChange({ ...content, focus: i })}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    open ? "bg-[#EBD5D2] text-[#A66E70]" : "bg-[#F4F0EB] text-[#827B74]"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 truncate text-sm font-semibold">
                  {kindLabel(s.kind)}
                  <span className="font-normal text-[#A29A91]"> · {summary}</span>
                </span>
              </button>

              {open && (
                <div className="flex shrink-0 gap-1">
                  <MiniBtn label="Move up" onClick={() => move(i, -1)}>
                    <ArrowUp size={14} />
                  </MiniBtn>
                  <MiniBtn label="Move down" onClick={() => move(i, 1)}>
                    <ArrowDown size={14} />
                  </MiniBtn>
                  <MiniBtn
                    label="Delete slide"
                    danger
                    onClick={() => update(slides.filter((x) => x.id !== s.id), i - 1)}
                  >
                    <Trash2 size={14} />
                  </MiniBtn>
                </div>
              )}
            </div>

            {open && (
              <div className="space-y-4 border-t border-[#EBD5D2] p-4">
                <SlideFields slide={s} onChange={(p) => patch(s.id, p)} />
              </div>
            )}
          </div>
        );
      })}

      <div className="pt-2">
        <p className="mb-2 text-sm font-medium text-[#514C46]">Add another slide</p>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              onClick={() => update([...slides, newSlide(k.kind)], slides.length)}
              className="flex items-center gap-1 rounded-full border border-[#EAE5DF] bg-white px-3 py-1.5 text-xs font-medium text-[#6B655F] transition hover:border-[#C58D8D]"
            >
              <Plus size={12} /> {k.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniBtn({
  children,
  label,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`rounded-lg border border-[#EAE5DF] bg-white p-1.5 hover:bg-[#F4F0EB] ${
        danger ? "text-red-500" : "text-[#6B655F]"
      }`}
    >
      {children}
    </button>
  );
}

export const wrappedPage = definePage<Content>({
  type: "wrapped",
  label: "Wrapped recap",
  description: "A tappable story with big, bold slides.",
  icon: BarChart3,
  defaultContent: () => ({ slides: defaultSlides(), focus: 0 }),
  Editor,
  View,
});