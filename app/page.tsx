"use client";

import { useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
  useInView,
  type MotionValue,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  Heart,
  Sparkles,
  Play,
  Image as ImageIcon,
  Mail,
  PartyPopper,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  DATA                                                               */
/* ------------------------------------------------------------------ */

const demoScreens = [
  {
    label: "Welcome",
    eyebrow: "A LITTLE SOMETHING FOR YOU",
    title: "Happy Birthday, Name!",
    description: "Someone made something special just for you.",
    button: "Let's open it",
  },
  {
    label: "Memories",
    eyebrow: "LITTLE MOMENTS, BIG MEMORIES",
    title: "Remember these?",
    description: "A collection of moments worth keeping forever.",
    button: "See what else",
  },
  {
    label: "Surprise",
    eyebrow: "ONE LAST THING...",
    title: "A letter for you.",
    description: "Some things are better said from the heart.",
    button: "Read your letter",
  },
  {
    label: "The end",
    eyebrow: "THAT'S A WRAP!",
    title: "You're one of a kind.",
    description: "Made with love. Just for you. Always.",
    button: "Start again",
  },
];

const templates = [
  {
    number: "01",
    name: "Birthday",
    description: "Make their day unforgettable.",
    color: "#F5C2C5",
    icon: Gift,
    tag: "Most popular",
  },
  {
    number: "02",
    name: "Anniversary",
    description: "Celebrate your story together.",
    color: "#D8C9F4",
    icon: Heart,
    tag: "Coming soon",
  },
  {
    number: "03",
    name: "Invitations",
    description: "Give them something to look forward to.",
    color: "#F5D995",
    icon: Mail,
    tag: "Coming soon",
  },
];

const marqueeItems = [
  "memories",
  "a love letter",
  "a mini quiz",
  "a countdown",
  "a playlist",
  "surprises",
  "inside jokes",
];

const steps = [
  {
    n: "01",
    title: "Choose a template",
    text: "Pick the occasion and the experience you want to create.",
    color: "#F5C2C5",
  },
  {
    n: "02",
    title: "Make it personal",
    text: "Add your photos, messages, memories, and little surprises.",
    color: "#D8C9F4",
  },
  {
    n: "03",
    title: "Send the link",
    text: "Share it with someone special. Let them unwrap it.",
    color: "#F5D995",
  },
];

/* ------------------------------------------------------------------ */
/*  TEXT ANIMATION HELPERS                                             */
/* ------------------------------------------------------------------ */

/** Words slide up out of a mask, one after another, when scrolled into view. */
function Reveal({
  text,
  className = "",
  delay = 0,
  rotate = 8,
}: {
  text: string;
  className?: string;
  delay?: number;
  rotate?: number;
}) {
  const words = text.split(" ");

  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <RevealWord
          key={i}
          word={word}
          rotate={rotate}
          delay={delay + i * 0.07}
        />
      ))}
    </span>
  );
}

function RevealWord({
  word,
  rotate,
  delay,
}: {
  word: string;
  rotate: number;
  delay: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  // Watch the static mask, NOT the moving word (it's clipped, so it would never count as visible)
  const inView = useInView(ref, { once: true, margin: "0px 0px -80px 0px" });

  return (
    <span
      ref={ref}
      aria-hidden
      className="mr-[0.25em] inline-block overflow-hidden pb-[0.15em] align-bottom"
    >
      <motion.span
        className="inline-block origin-bottom-left"
        initial={reduce ? false : { y: "115%", rotate }}
        animate={
          reduce || inView ? { y: 0, rotate: 0 } : { y: "115%", rotate }
        }
        transition={{
          type: "spring",
          damping: 16,
          stiffness: 110,
          delay,
        }}
      >
        {word}
      </motion.span>
    </span>
  );
}

/** Letters pop in on load, then jump when you hover over them. */
function Bounce({ text, delay = 0 }: { text: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  let idx = 0;

  return (
    <span aria-label={text} className="cursor-default">
      {words.map((word, wi) => (
        <span key={wi}>
          {/* each word stays together, but the line can wrap between words */}
          <span className="inline-block whitespace-nowrap">
            {word.split("").map((char) => {
              const i = idx++;
              return (
                <motion.span
                  key={i}
                  aria-hidden
                  className="inline-block"
                  initial={reduce ? false : { y: 70, opacity: 0, rotate: -12 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  whileHover={{ y: -14, rotate: i % 2 === 0 ? -8 : 8, scale: 1.12 }}
                  transition={{
                    type: "spring",
                    damping: 11,
                    stiffness: 160,
                    delay: delay + i * 0.045,
                  }}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

/** A single word that fades up as scroll progress passes through its range. */
function FillWord({
  word,
  progress,
  range,
  reduce,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  reduce: boolean;
}) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  const y = useTransform(progress, range, [10, 0]);

  return (
    <motion.span
      className="mr-[0.25em] inline-block"
      style={reduce ? undefined : { opacity, y }}
    >
      {word}
    </motion.span>
  );
}

/** Text that lights up word-by-word as you scroll past it. */
function ScrollFill({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });
  const words = text.split(" ");

  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = start + 1 / words.length;
        return (
          <FillWord
            key={i}
            word={word}
            progress={scrollYProgress}
            range={[start, end]}
            reduce={reduce}
          />
        );
      })}
    </p>
  );
}

/** A row of big text that slides sideways as the page scrolls. */
function ScrollMarquee({
  reverse = false,
  progress,
}: {
  reverse?: boolean;
  progress: MotionValue<number>;
}) {
  const x = useTransform(
    progress,
    [0, 1],
    reverse ? ["-45%", "0%"] : ["0%", "-45%"]
  );
  const items = [...marqueeItems, ...marqueeItems, ...marqueeItems];

  return (
    <motion.div style={{ x }} className="flex w-max items-center gap-10 py-2">
      {items.map((item, i) => {
        const outlined = (i + (reverse ? 1 : 0)) % 2 === 1;
        return (
          <span key={i} className="flex items-center gap-10">
            <span
              className="whitespace-nowrap text-5xl font-black tracking-[-2px] md:text-8xl"
              style={
                outlined
                  ? { color: "transparent", WebkitTextStroke: "2px #302B3D" }
                  : { color: "#302B3D" }
              }
            >
              {item}
            </span>
            <Sparkles className="shrink-0 text-[#E98F9A]" size={36} />
          </span>
        );
      })}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [screen, setScreen] = useState(0);
  const reduce = useReducedMotion();

  const nextScreen = () => {
    setScreen((current) => (current + 1) % demoScreens.length);
  };

  const current = demoScreens[screen];

  // Page-wide scroll progress (top bar + marquee)
  const { scrollYProgress } = useScroll();
  const progressBar = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 25,
    restDelta: 0.001,
  });

  // Hero parallax
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroTextY = useTransform(heroProgress, [0, 1], [0, -40]);
  const heroPreviewY = useTransform(heroProgress, [0, 1], [0, 25]);
  const stickerA = useTransform(heroProgress, [0, 1], [0, -60]);
  const stickerB = useTransform(heroProgress, [0, 1], [0, 50]);
  const stickerRotA = useTransform(heroProgress, [0, 1], [12, 60]);
  const stickerRotB = useTransform(heroProgress, [0, 1], [-12, -70]);

  // Final CTA spinning sparkle
  const ctaRef = useRef<HTMLElement>(null);
  const { scrollYProgress: ctaProgress } = useScroll({
    target: ctaRef,
    offset: ["start end", "end start"],
  });
  const ctaSpin = useTransform(ctaProgress, [0, 1], [0, 360]);
  const ctaScale = useTransform(ctaProgress, [0, 0.5, 1], [0.6, 1.4, 0.8]);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#FFF9F2] text-[#302B3D]">
      {/* SCROLL PROGRESS BAR */}
      <motion.div
        style={{ scaleX: progressBar }}
        className="fixed left-0 right-0 top-0 z-50 h-1 origin-left bg-[#E98F9A]"
      />

      {/* NAVBAR */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-10">
        <a href="#" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2A4A9] text-white">
            <Gift size={19} />
          </div>
          <span className="text-xl font-black tracking-[-1.2px]">
            UNWRAP<span className="text-[#E98F9A]">.</span>
          </span>
        </a>

        <div className="hidden items-center gap-9 text-sm font-semibold text-[#777181] md:flex">
          <a href="#templates" className="transition hover:text-[#E98F9A]">
            Explore
          </a>
          <a href="#how" className="transition hover:text-[#E98F9A]">
            How it works
          </a>
          <a href="#templates" className="transition hover:text-[#E98F9A]">
            What's possible
          </a>
        </div>

        <a
          href="/dashboard"
          className="flex items-center gap-2 rounded-full bg-[#302B3D] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#494257]"
        >
          Get started <ArrowUpRight size={16} />
        </a>
      </nav>

      {/* HERO */}
      <section
        ref={heroRef}
        className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 md:grid-cols-2 md:px-10 md:pb-32 md:pt-20"
      >
        <motion.div
          style={reduce ? undefined : { y: heroTextY }}
          className="relative z-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#F0D9D5] bg-white/70 px-4 py-2 text-xs font-bold tracking-wide text-[#B87980]"
          >
            <motion.span
              animate={{ rotate: [0, 20, -20, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
              className="inline-flex"
            >
              <Sparkles size={14} />
            </motion.span>
            MAKE SOMETHING PERSONAL
          </motion.div>

          <h1 className="max-w-xl text-[2.6rem] font-black leading-[1.06] tracking-[-2.5px] sm:text-6xl sm:tracking-[-3px] md:text-7xl">
            <span className="block overflow-hidden pb-1">
              <Reveal text="Not just a link." delay={0.1} />
            </span>
            <span className="relative inline-block text-[#E98F9A]">
              <Bounce text="An experience." delay={0.5} />
              <svg
                className="absolute -bottom-2 left-0 w-full"
                viewBox="0 0 400 14"
                fill="none"
              >
                <motion.path
                  d="M3 9C100 1 290 1 397 8"
                  stroke="#E9C77C"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 1.5, ease: "easeOut" }}
                />
              </svg>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.1 }}
            className="mt-8 max-w-md text-base leading-8 text-[#777181] md:text-lg"
          >
            Create little corners of the internet made for someone special.
            Fill them with memories, surprises, games, and things they won't
            expect.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.3 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <a
              href="/dashboard"
              className="group flex items-center gap-3 rounded-full bg-[#E98F9A] px-7 py-4 font-bold text-white shadow-lg shadow-[#E98F9A]/20 transition hover:-translate-y-1 hover:bg-[#DF7D8A]"
            >
              Create your experience
              <ArrowRight
                size={18}
                className="transition group-hover:translate-x-1"
              />
            </a>

            <button
              onClick={() => setScreen(0)}
              className="flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-[#777181] transition hover:text-[#E98F9A]"
            >
              <Play size={16} fill="currentColor" />
              Try the demo
            </button>
          </motion.div>

          <div className="mt-12 flex items-center gap-3 text-xs font-semibold text-[#A49BA8]">
            <div className="flex -space-x-2">
              <div className="h-7 w-7 rounded-full border-2 border-[#FFF9F2] bg-[#F5C2C5]" />
              <div className="h-7 w-7 rounded-full border-2 border-[#FFF9F2] bg-[#D8C9F4]" />
              <div className="h-7 w-7 rounded-full border-2 border-[#FFF9F2] bg-[#F5D995]" />
            </div>
            Made for the people who matter.
          </div>
        </motion.div>

        {/* PRODUCT PREVIEW */}
        <motion.div
          style={reduce ? undefined : { y: heroPreviewY }}
          className="relative mx-auto w-full max-w-[540px]"
        >
          <motion.div
            initial={{ opacity: 0, y: 30, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <motion.div
              style={reduce ? undefined : { y: stickerA, rotate: stickerRotA }}
              className="absolute -right-2 -top-8 z-20 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5D995] text-[#6C5831] shadow-lg md:-right-7"
            >
              <Sparkles size={27} />
            </motion.div>

            <motion.div
              style={reduce ? undefined : { y: stickerB, rotate: stickerRotB }}
              className="absolute -bottom-7 -left-2 z-20 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D8C9F4] text-[#62527E] shadow-lg"
            >
              <Heart size={25} fill="currentColor" />
            </motion.div>

            <div className="overflow-hidden rounded-[28px] border border-[#EAE0DB] bg-white shadow-[0_30px_80px_rgba(69,48,57,0.13)]">
              {/* Browser bar */}
              <div className="flex items-center justify-between border-b border-[#F0EAE7] bg-[#FFFCFA] px-5 py-4">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#F3A4A5]" />
                  <div className="h-2.5 w-2.5 rounded-full bg-[#F4D58D]" />
                  <div className="h-2.5 w-2.5 rounded-full bg-[#A9D7B8]" />
                </div>
                <div className="rounded-full bg-[#F4EFEB] px-5 py-1.5 text-[10px] font-medium text-[#A49BA8]">
                  unwrap.me / abby-26
                </div>
                <div className="w-8" />
              </div>

              {/* Preview content */}
              <div className="relative min-h-[430px] overflow-hidden bg-[#F9F0EE] px-6 py-8 sm:px-10 sm:py-10">
                <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[28px] border-[#F1D4D1] opacity-70" />
                <div className="absolute -bottom-16 -left-10 h-48 w-48 rotate-45 rounded-[40px] bg-[#E9DDF5] opacity-70" />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={screen}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="relative z-10 flex min-h-[350px] flex-col items-center justify-center text-center"
                  >
                    <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#E98F9A] shadow-sm">
                      {screen === 0 && <PartyPopper size={25} />}
                      {screen === 1 && <ImageIcon size={25} />}
                      {screen === 2 && <Mail size={25} />}
                      {screen === 3 && <Heart size={25} />}
                    </div>

                    <p className="text-[10px] font-black tracking-[3px] text-[#C27F83]">
                      {current.eyebrow}
                    </p>

                    <h2 className="mt-5 max-w-sm text-4xl font-black leading-tight tracking-[-1.8px] text-[#3D3548] sm:text-5xl">
                      {current.title}
                    </h2>

                    <p className="mt-5 max-w-xs text-sm leading-7 text-[#8A7D88]">
                      {current.description}
                    </p>

                    {screen === 1 && (
                      <div className="mt-7 grid w-full max-w-[240px] grid-cols-3 gap-2">
                        <div className="h-16 rotate-[-4deg] rounded-xl bg-[#E9B5B6]" />
                        <div className="h-16 translate-y-2 rotate-3 rounded-xl bg-[#D7C8ED]" />
                        <div className="h-16 rotate-[-2deg] rounded-xl bg-[#F1D58E]" />
                      </div>
                    )}

                    {screen === 2 && (
                      <div className="mt-7 w-full max-w-[260px] rounded-2xl bg-white/80 p-4 text-left shadow-sm">
                        <div className="mb-3 h-2 w-12 rounded-full bg-[#F1C5C5]" />
                        <div className="h-2 w-full rounded-full bg-[#EAE2E3]" />
                        <div className="mt-2 h-2 w-4/5 rounded-full bg-[#EAE2E3]" />
                        <div className="mt-2 h-2 w-3/5 rounded-full bg-[#EAE2E3]" />
                      </div>
                    )}

                    <button
                      onClick={nextScreen}
                      className="mt-8 flex items-center gap-3 rounded-full bg-[#E98F9A] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#E98F9A]/20 transition hover:-translate-y-1 hover:bg-[#DF7D8A]"
                    >
                      {current.button}
                      <ChevronRight size={17} />
                    </button>
                  </motion.div>
                </AnimatePresence>

                {/* Preview progress */}
                <div className="relative z-10 mt-5 flex items-center justify-center gap-2">
                  {demoScreens.map((item, index) => (
                    <button
                      key={item.label}
                      onClick={() => setScreen(index)}
                      aria-label={`Show ${item.label} preview`}
                      className={`h-1.5 rounded-full transition-all ${
                        screen === index
                          ? "w-8 bg-[#E98F9A]"
                          : "w-2 bg-[#DCCBCB]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#F0EAE7] px-5 py-4">
                <div>
                  <p className="text-xs font-bold">A birthday experience</p>
                  <p className="mt-1 text-[10px] text-[#A49BA8]">
                    A little demo of what's possible
                  </p>
                </div>
                <button
                  onClick={() => setScreen(0)}
                  className="flex items-center gap-1.5 text-xs font-bold text-[#E98F9A] hover:text-[#D67581]"
                >
                  <RotateCcw size={13} /> Restart
                </button>
              </div>
            </div>

            <p className="mt-5 text-center text-[10px] font-semibold tracking-wide text-[#A49BA8]">
              THIS IS JUST A TASTE OF WHAT YOU CAN CREATE
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* SCROLL MARQUEE */}
      <section
        aria-label="Things you can put in an experience"
        className="overflow-hidden border-y border-[#F0E5DF] bg-[#FFFDFB] py-6"
      >
        <ScrollMarquee progress={scrollYProgress} />
        <ScrollMarquee progress={scrollYProgress} reverse />
      </section>

      {/* MANIFESTO (text lights up as you scroll) */}
      <section className="bg-[#302B3D] px-6 py-28 text-[#FFF9F2] md:px-10 md:py-40">
        <div className="mx-auto max-w-5xl">
          <p className="mb-8 flex items-center gap-2 text-xs font-black tracking-[3px] text-[#F5D995]">
            <Sparkles size={14} /> WHY IT MATTERS
          </p>
          <ScrollFill
            text="Anyone can send a text. Few people make someone stop, smile, and read every single word. Be one of them."
            className="text-[2rem] font-black leading-[1.15] tracking-[-1.5px] sm:text-5xl md:text-7xl"
          />
        </div>
      </section>

      {/* TEMPLATE EXPLORER */}
      <section id="templates" className="border-b border-[#F0E5DF] bg-[#FFFDFB]">
        <div className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-24">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-3 text-xs font-black tracking-[2px] text-[#E18C96]">
                <Reveal text="YOUR MOMENT, YOUR WAY" />
              </p>
              <h2 className="text-3xl font-black tracking-[-1.5px] md:text-5xl">
                <Reveal text="What are we celebrating?" delay={0.1} />
              </h2>
              <motion.p
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="mt-3 text-sm text-[#8A8290]"
              >
                Start with an idea. Make it yours.
              </motion.p>
            </div>
            <span className="text-xs font-semibold text-[#AAA0AA]">
              MORE EXPERIENCES ON THE WAY{" "}
              <Sparkles className="ml-1 inline" size={13} />
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {templates.map((template, index) => {
              const Icon = template.icon;
              const available = index === 0;

              return (
                <motion.div
                  key={template.name}
                  initial={
                    reduce
                      ? false
                      : { opacity: 0, y: 50, rotate: index % 2 === 0 ? -3 : 3 }
                  }
                  whileInView={{
                    opacity: available ? 1 : 0.75,
                    y: 0,
                    rotate: 0,
                  }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{
                    type: "spring",
                    damping: 16,
                    stiffness: 100,
                    delay: index * 0.12,
                  }}
                  whileHover={available ? { y: -7 } : {}}
                  className={`group relative overflow-hidden rounded-[24px] border border-[#EEE5E0] bg-white p-6 ${
                    available
                      ? "cursor-pointer hover:shadow-xl hover:shadow-[#5C4750]/5"
                      : ""
                  }`}
                >
                  <div
                    className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl transition group-hover:rotate-[-6deg]"
                    style={{ backgroundColor: template.color }}
                  >
                    <Icon size={27} strokeWidth={1.8} />
                  </div>

                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[10px] font-bold tracking-widest text-[#B5AAB1]">
                      {template.number}
                    </span>
                    <span className="rounded-full bg-[#F8F2EF] px-2.5 py-1 text-[9px] font-bold text-[#A18B8C]">
                      {template.tag}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black tracking-tight">
                    {template.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#8A8290]">
                    {template.description}
                  </p>

                  <div className="mt-7 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#E18C96]">
                      {available ? "Explore template" : "Coming soon"}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF3F1] text-[#E18C96] transition group-hover:bg-[#E98F9A] group-hover:text-white">
                      <ArrowUpRight size={17} />
                    </div>
                  </div>

                  {available && (
                    <a
                      href="/dashboard"
                      aria-label="Create a birthday experience"
                      className="absolute inset-0"
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28">
        <div className="grid gap-14 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div>
            <p className="mb-3 text-xs font-black tracking-[2px] text-[#E18C96]">
              <Reveal text="SIMPLE AS THAT" />
            </p>
            <h2 className="text-4xl font-black leading-tight tracking-[-2px] md:text-5xl">
              <Reveal text="You bring the memories." delay={0.1} />
              <span className="block text-[#E98F9A]">
                <Reveal text="We make it an experience." delay={0.35} />
              </span>
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="mt-6 max-w-sm text-sm leading-7 text-[#8A8290]"
            >
              No coding. No complicated setup. Just choose a starting point,
              add your personal touch, and share something they'll love opening.
            </motion.p>
          </div>

          <div className="space-y-4">
            {steps.map((step, i) => (
              <motion.div
                key={step.n}
                initial={reduce ? false : { opacity: 0, x: 80 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{
                  type: "spring",
                  damping: 18,
                  stiffness: 100,
                  delay: i * 0.15,
                }}
                className="flex items-center gap-5 rounded-2xl border border-[#EEE5E0] bg-white p-5"
              >
                <motion.div
                  initial={reduce ? false : { rotate: -180, scale: 0 }}
                  whileInView={{ rotate: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{
                    type: "spring",
                    damping: 10,
                    stiffness: 120,
                    delay: 0.3 + i * 0.15,
                  }}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-black"
                  style={{ backgroundColor: step.color }}
                >
                  {step.n}
                </motion.div>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className="mt-1 text-xs leading-6 text-[#8A8290]">
                    {step.text}
                  </p>
                </div>
                <ArrowRight className="ml-auto shrink-0 text-[#C8B9BC]" size={18} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section ref={ctaRef} className="px-6 pb-16 md:px-10">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[#EFC1C2] px-7 py-16 text-center md:py-20">
          <div className="absolute -left-12 -top-16 h-48 w-48 rounded-full border-[28px] border-white/20" />
          <div className="absolute -bottom-20 -right-10 h-56 w-56 rotate-12 rounded-[40px] bg-[#D9C9EE]/60" />

          <div className="relative z-10 mx-auto max-w-2xl">
            <motion.div
              style={reduce ? undefined : { rotate: ctaSpin, scale: ctaScale }}
              className="mx-auto mb-5 flex w-fit text-white"
            >
              <Sparkles size={30} />
            </motion.div>
            <h2 className="text-4xl font-black tracking-[-2px] text-[#473744] md:text-6xl">
              <Reveal text="Someone deserves something special." rotate={14} />
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.7, duration: 0.6 }}
              className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#765C6B]"
            >
              Make something they'll remember. It starts with you.
            </motion.p>
            <motion.a
              href="/dashboard"
              initial={reduce ? false : { opacity: 0, scale: 0.7 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{
                type: "spring",
                damping: 10,
                stiffness: 150,
                delay: 0.9,
              }}
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#302B3D] px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-[#494257]"
            >
              Make something special <ArrowRight size={17} />
            </motion.a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 pb-8 text-xs font-medium text-[#A49BA8] md:px-10">
        <span className="font-black tracking-wide text-[#302B3D]">
          UNWRAP<span className="text-[#E98F9A]">.</span>
        </span>
        <span>Not just a link. An experience.</span>
        <span>Made with a little extra love. © 2026</span>
      </footer>
    </main>
  );
}