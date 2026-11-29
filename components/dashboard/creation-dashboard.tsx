"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";

import {
  ArrowRight,
  ArrowUpRight,
  FolderHeart,
  Gift,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Trash2,
  Sparkles,
  X,
} from "lucide-react";

import { experienceTypes } from "@/config/experience-types";
import { signOut } from "@/app/auth/actions";
import { deleteExperience } from "@/app/actions/experiences";

/** What the dashboard needs to know about one saved experience. */
export type CreationSummary = {
  id: string;
  occasionName: string;
  recipient: string;
  status: "draft" | "published";
  slug: string | null;
  pageCount: number;
  updatedAt: string;
  /** When the free link ends (null = never). */
  expiresAt: string | null;
  /** The free link has already ended. */
  ended: boolean;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC", // same text on server and browser, so no hydration mismatch
  });

/* ------------------------------------------------------------------ */
/*  TEXT ANIMATION HELPERS                                             */
/* ------------------------------------------------------------------ */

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
  // Watch the static mask, NOT the moving word (it is clipped, so it would never count as visible)
  const inView = useInView(ref, { once: true, margin: "0px 0px -60px 0px" });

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
        transition={{ type: "spring", damping: 16, stiffness: 110, delay }}
      >
        {word}
      </motion.span>
    </span>
  );
}

/** Words slide up out of a mask when scrolled into view. */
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
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((word, i) => (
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

/** Letters pop in one by one and jump when hovered. */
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
                  initial={reduce ? false : { y: 50, opacity: 0, rotate: -12 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  whileHover={{ y: -10, rotate: i % 2 === 0 ? -8 : 8, scale: 1.12 }}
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

/** Fades + springs up when scrolled into view (for non-clipped elements). */
const springIn = (delay = 0, reduce: boolean | null = false) => ({
  initial: reduce ? false : { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-50px" },
  transition: { type: "spring" as const, damping: 17, stiffness: 100, delay },
});

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function CreationDashboard({
  creations,
  email,
  credits,
  planUntil,
  avatarUrl,
}: {
  creations: CreationSummary[];
  email: string;
  avatarUrl: string | null;
  credits: number;
  /** Set while the user is on the monthly plan (null = free plan). */
  planUntil: string | null;
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // The page passes planUntil only when the user is Pro, so null = free plan
  const isPro = planUntil !== null;

  const remove = (c: CreationSummary) => {
    const name = c.recipient || "this experience";
    if (!window.confirm(`Delete the experience for ${name}? This can't be undone.`)) {
      return;
    }
    setDeleteError(null);
    setDeletingId(c.id);
    startTransition(async () => {
      const res = await deleteExperience(c.id);
      setDeletingId(null);
      if (!res.ok) return setDeleteError(res.error);
      router.refresh();
    });
  };
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll();
  const progressBar = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 25,
    restDelta: 0.001,
  });

  const available = experienceTypes.filter(
    (item) => item.status === "available"
  );

  const upcoming = experienceTypes.filter(
    (item) => item.status === "coming-soon"
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-[#FCFBF9] text-[#292724]">
      {/* SCROLL PROGRESS BAR */}
      <motion.div
        style={{ scaleX: progressBar }}
        className="fixed left-0 right-0 top-0 z-[60] h-[3px] origin-left bg-[#D99DA0]"
      />

      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-[#EFEEEB] bg-[#FCFBF9]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 md:px-8">
          <Link
            href="/"
            aria-label="Unwrap home"
            className="group flex items-center gap-2"
          >
            <motion.div
              whileHover={{ rotate: [0, -12, 12, 0], scale: 1.1 }}
              transition={{ duration: 0.5 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2A4A9] text-white"
            >
              <Gift size={19} />
            </motion.div>
            <span className="text-[27px] font-black tracking-[-2px]">
              unwrap<span className="text-[#D99DA0]">.</span>
            </span>
          </Link>

          {/* DESKTOP NAV */}
          <nav className="hidden items-center gap-9 md:flex">
            <a
              href="#create"
              className="text-[13px] font-medium text-[#77736F] transition hover:text-[#292724]"
            >
              Create
            </a>

            <a
              href="#creations"
              className="text-[13px] font-medium text-[#77736F] transition hover:text-[#292724]"
            >
              My creations
            </a>

            <a
              href="#upcoming"
              className="text-[13px] font-medium text-[#77736F] transition hover:text-[#292724]"
            >
              Coming soon
            </a>
          </nav>

          {/* RIGHT SIDE */}
          <div className="hidden items-center gap-3 md:flex">
            <span
              className="rounded-full border border-[#ECE9E4] px-3 py-1.5 text-[11px] font-semibold text-[#77736F]"
              title="Credits unlock premium pages"
            >
              {planUntil
                ? `Pro · until ${formatDate(planUntil)}`
                : `${credits} ${credits === 1 ? "credit" : "credits"}`}
            </span>

            {/* FREE PLAN: show badge + upgrade button */}
            {!isPro && (
              <>
                <span className="rounded-full bg-[#F4F0EB] px-3 py-1.5 text-[11px] font-semibold text-[#9B958E]">
                  Free plan
                </span>
                <Link
                  href="/upgrade"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#292724] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-black"
                >
                  <Sparkles size={12} /> Unlock Premium
                </Link>
              </>
            )}

            {/* PROFILE ICON (links to /profile) */}
            <Link href="/profile" aria-label="Your profile" title={email}>
              <motion.div
                whileHover={{ rotate: [0, -12, 12, 0], scale: 1.1 }}
                transition={{ duration: 0.5 }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#F3E8E5] text-sm font-semibold uppercase text-[#9C7471]"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt=""
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  email.charAt(0) || "U"
                )}
              </motion.div>
            </Link>

            <form action={signOut}>
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#A09B95] transition hover:bg-[#F2EFEB] hover:text-[#292724]"
              >
                <LogOut size={16} />
              </button>
            </form>
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
            className="rounded-lg p-2 text-[#514C47] hover:bg-[#F2EFEB] md:hidden"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {/* MOBILE NAV */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-[#EFEEEB] bg-[#FCFBF9] md:hidden"
            >
              <div className="flex flex-col gap-1 px-5 py-4">
                {[
                  { label: "Create", href: "#create" },
                  { label: "My creations", href: "#creations" },
                  { label: "Coming soon", href: "#upcoming" },
                ].map((item, i) => (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.06 }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-3 text-sm text-[#625D57] hover:bg-[#F3F0EC]"
                  >
                    {item.label}
                  </motion.a>
                ))}

                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm text-[#625D57] hover:bg-[#F3F0EC]"
                >
                  Profile
                </Link>

                {!isPro && (
                  <Link
                    href="/upgrade"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-1 inline-flex items-center gap-2 rounded-lg bg-[#292724] px-3 py-3 text-sm font-semibold text-white"
                  >
                    <Sparkles size={14} /> Unlock Premium
                  </Link>
                )}

                <form action={signOut}>
                  <button
                    type="submit"
                    className="w-full rounded-lg px-3 py-3 text-left text-sm text-[#625D57] hover:bg-[#F3F0EC]"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-[1100px] px-5 pb-24 pt-12 md:px-8 md:pt-16">
        {/* WELCOME */}
        <section className="mb-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-4 flex items-center gap-2 text-[#C68D8D]"
          >
            <motion.span
              animate={reduce ? undefined : { rotate: [0, 25, -25, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
              className="inline-flex"
            >
              <Sparkles size={15} />
            </motion.span>
            <span className="text-[11px] font-semibold uppercase tracking-[2px]">
              Your creative space
            </span>
          </motion.div>

          <h1 className="max-w-[650px] text-[38px] font-semibold leading-[1.12] tracking-[-2px] sm:text-[48px] md:text-[55px]">
            <span className="block overflow-hidden pb-1">
              <Reveal text="Make something" delay={0.1} />
            </span>
            <span className="block font-serif font-normal italic text-[#C58D8D]">
              <Bounce text="meaningful." delay={0.45} />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1 }}
            className="mt-5 max-w-[450px] text-[14px] leading-7 text-[#89837D] md:text-[15px]"
          >
            Little moments deserve big feelings. Create a personalized
            experience for someone special.
          </motion.p>
        </section>

        {/* CREATE SECTION */}
        <section id="create" className="scroll-mt-28">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[2px] text-[#AAA39B]">
                <Reveal text="GET STARTED" />
              </p>
              <h2 className="text-[21px] font-semibold tracking-[-0.6px] md:text-[26px]">
                <Reveal text="What would you like to create?" delay={0.1} />
              </h2>
            </div>
          </div>

          {/* FEATURED AVAILABLE EXPERIENCE */}
          {available.map((experience, index) => {
            const Icon = experience.icon;

            return (
              <motion.div
                key={experience.id}
                {...springIn(0.1 + index * 0.1, reduce)}
                className="mb-5"
              >
                <Link
                  href={experience.href}
                  className="group relative block overflow-hidden rounded-[22px] border border-[#F0E4E1] bg-[#F9EEEE] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(170,120,120,0.12)]"
                >
                  <div className="relative flex min-h-[245px] flex-col justify-between gap-8 p-7 sm:flex-row sm:items-center sm:p-10">
                    {/* TEXT */}
                    <div className="relative z-10 max-w-[430px]">
                      <span className="mb-5 inline-flex rounded-full bg-white/75 px-3 py-1.5 text-[9px] font-bold tracking-[1.5px] text-[#B47B80]">
                        {experience.label || "AVAILABLE NOW"}
                      </span>

                      <h3 className="text-[30px] font-semibold tracking-[-1.5px] text-[#513D3C] sm:text-[38px]">
                        <Reveal
                          text={`${experience.name} experiences`}
                          delay={0.15}
                        />
                      </h3>

                      <motion.p
                        initial={reduce ? false : { opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.5, duration: 0.6 }}
                        className="mt-2 text-[13px] leading-6 text-[#927D7A]"
                      >
                        {experience.description}
                      </motion.p>

                      <div className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#B87F83] px-5 py-3 text-[12px] font-semibold text-white transition group-hover:bg-[#A96E73]">
                        Start creating
                        <ArrowRight
                          size={15}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </div>
                    </div>

                    {/* DECORATIVE VISUAL */}
                    <div className="relative mx-auto flex h-[150px] w-[190px] shrink-0 items-center justify-center sm:mr-8 sm:h-[180px] sm:w-[220px]">
                      <div className="absolute h-[150px] w-[150px] rotate-[-9deg] rounded-[26px] bg-[#F0D7D6] sm:h-[170px] sm:w-[170px]" />

                      <motion.div
                        initial={{ rotate: 7 }}
                        animate={
                          reduce
                            ? undefined
                            : { y: [0, -9, 0], rotate: [7, 3, 7] }
                        }
                        transition={{
                          duration: 5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="absolute flex h-[145px] w-[145px] items-center justify-center rounded-[25px] border border-white/80 bg-[#FFFDFC] shadow-xl sm:h-[165px] sm:w-[165px]"
                      >
                        <div className="flex flex-col items-center gap-3">
                          <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-[#F9EEEE] text-[#C08085]">
                            <Icon size={31} strokeWidth={1.5} />
                          </div>
                          <span className="font-serif text-[19px] italic text-[#947475]">
                            made with love
                          </span>
                        </div>
                      </motion.div>

                      <motion.span
                        animate={
                          reduce
                            ? undefined
                            : { scale: [1, 1.35, 1], rotate: [0, 20, 0] }
                        }
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="absolute -right-1 top-2 text-[#CB9697]"
                      >
                        <Sparkles size={24} />
                      </motion.span>
                      <motion.span
                        animate={
                          reduce
                            ? undefined
                            : { scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }
                        }
                        transition={{
                          duration: 3,
                          delay: 0.8,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="absolute bottom-4 left-0 text-[#CB9697]"
                      >
                        <Sparkles size={17} />
                      </motion.span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}

          {/* UPCOMING EXPERIENCES */}
          <div id="upcoming" className="scroll-mt-28 pt-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-semibold md:text-[18px]">
                  <Reveal text="More ways to celebrate" />
                </h3>
                <motion.p
                  initial={reduce ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="mt-1 text-[12px] text-[#9B958E]"
                >
                  More meaningful experiences are on their way.
                </motion.p>
              </div>
              <span className="shrink-0 rounded-full border border-[#ECE9E4] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-[#A29C94]">
                Coming soon
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {upcoming.map((experience, index) => {
                const Icon = experience.icon;

                return (
                  <motion.div
                    key={experience.id}
                    initial={
                      reduce
                        ? false
                        : {
                            opacity: 0,
                            y: 40,
                            rotate: index % 2 === 0 ? -3 : 3,
                          }
                    }
                    whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{
                      type: "spring",
                      damping: 14,
                      stiffness: 100,
                      delay: index * 0.12,
                    }}
                    whileHover={{ y: -5 }}
                    className="rounded-[18px] border border-[#EFEEEA] bg-white p-5 transition-colors hover:border-[#DDD8D1]"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <motion.div
                        whileHover={{ rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 0.5 }}
                        className="flex h-11 w-11 items-center justify-center rounded-[13px]"
                        style={{
                          backgroundColor: experience.iconBackground,
                          color: experience.accent,
                        }}
                      >
                        <Icon size={21} strokeWidth={1.6} />
                      </motion.div>

                      <span className="text-[9px] font-semibold uppercase tracking-wider text-[#B1AAA2]">
                        Soon
                      </span>
                    </div>

                    <h4 className="text-[15px] font-semibold">
                      {experience.name}
                    </h4>

                    <p className="mt-1 text-[12px] leading-5 text-[#9A948D]">
                      {experience.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* MY CREATIONS */}
        <section
          id="creations"
          className="mt-20 scroll-mt-28 border-t border-[#EFEEEA] pt-9"
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[2px] text-[#AAA39B]">
                <Reveal text="YOUR WORKSPACE" />
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.7px] md:text-[28px]">
                <Reveal text="My creations" delay={0.1} />
              </h2>
            </div>

            <span className="hidden text-[11px] text-[#A7A199] sm:block">
              Your personal collection
            </span>
          </div>

          {creations.length > 0 ? (
            <>
              {deleteError && (
                <p role="alert" className="mb-3 text-[12px] text-red-500">
                  {deleteError}
                </p>
              )}
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {creations.map((c, index) => (
                  <motion.li
                    key={c.id}
                    {...springIn(index * 0.06, reduce)}
                    className="flex flex-col justify-between gap-5 rounded-[18px] border border-[#EFEEEA] bg-white p-5"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">
                          {c.occasionName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
                            c.ended
                              ? "bg-[#F6E3E1] text-[#B0615B]"
                              : c.status === "published"
                                ? "bg-[#E4F0E7] text-[#5E8068]"
                                : "bg-[#F4F0EB] text-[#9B958E]"
                          }`}
                        >
                          {c.ended ? "Ended" : c.status === "published" ? "Live" : "Draft"}
                        </span>
                      </div>
                      <h3 className="text-[17px] font-semibold">
                        For {c.recipient || "someone special"}
                      </h3>
                      <p className="mt-1 text-[12px] text-[#9B958E]">
                        {c.pageCount} {c.pageCount === 1 ? "page" : "pages"} · Edited{" "}
                        {formatDate(c.updatedAt)}
                        {c.status === "published" && c.expiresAt && !c.ended
                          ? ` · Link ends ${formatDate(c.expiresAt)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/edit/${c.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#292724] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-black"
                      >
                        <Pencil size={12} /> Edit
                      </Link>
                      {c.status === "published" && c.slug && (
                        <Link
                          href={`/e/${c.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DF] px-4 py-2 text-[12px] font-semibold text-[#514C46] transition hover:bg-[#F4F0EB]"
                        >
                          View <ArrowUpRight size={12} />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => remove(c)}
                        disabled={deletingId === c.id}
                        aria-label={`Delete experience for ${c.recipient || "someone special"}`}
                        className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-[#B4AEA7] transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      >
                        {deletingId === c.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </>
          ) : (
            <>
              {/* EMPTY STATE */}
              <motion.div
                {...springIn(0.1, reduce)}
                className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E8E4DE] bg-white/70 px-6 py-14 text-center"
              >
                <motion.div
                  animate={
                    reduce ? undefined : { y: [0, -8, 0], rotate: [0, -6, 6, 0] }
                  }
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="mb-5 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#F8F0ED] text-[#BF8987]"
                >
                  <FolderHeart size={25} strokeWidth={1.5} />
                </motion.div>

                <h3 className="text-[16px] font-semibold md:text-[18px]">
                  <Reveal text="Your creations will live here." delay={0.2} />
                </h3>

                <motion.p
                  initial={reduce ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.7, duration: 0.6 }}
                  className="mt-2 max-w-[310px] text-[12px] leading-6 text-[#9B958E]"
                >
                  Every experience you create will be saved here, ready for you to
                  edit, preview, or share.
                </motion.p>

                <Link
                  href="/create/birthday"
                  className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold text-[#B77D80] transition hover:text-[#925E62]"
                >
                  Create your first experience
                  <ArrowUpRight size={14} />
                </Link>
              </motion.div>
            </>
          )}
        </section>

        {/* FOOTER */}
        <motion.footer
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-20 flex flex-col items-center justify-between gap-3 border-t border-[#EFEEEA] pt-7 text-center sm:flex-row sm:text-left"
        >
          <span className="text-[18px] font-black tracking-[-1px]">
            unwrap<span className="text-[#D99DA0]">.</span>
          </span>

          <p className="text-[11px] text-[#AAA39B]">
            Not just a link. An experience.
          </p>

          <span className="text-[10px] text-[#B4AEA7]">© 2026 UNWRAP</span>
        </motion.footer>
      </div>
    </main>
  );
}