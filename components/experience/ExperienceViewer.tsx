"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { themes, type Experience } from "@/lib/experience";
import { pageTypes } from "./registry";

/**
 * Plays an experience page by page.
 * The editor's "Play" button uses it now; the public link page will use it later.
 */
export default function ExperienceViewer({
  experience,
  onClose,
  watermark = false,
}: {
  experience: Experience;
  onClose?: () => void;
  /** Show a small "Made with Unwrap" footer (free accounts). */
  watermark?: boolean;
}) {
  const [index, setIndex] = useState(0);

  const theme = themes[experience.themeId ?? ""] ?? themes.scrapbook;
  const pages = experience.pages;
  const last = pages.length - 1;
  const page = pages[index];
  const definition = page ? pageTypes[page.type] : undefined;

  // Pages that fill the whole screen (no padding or gap around them)
  const fullBleed = page?.type === "countdown" || page?.type === "wrapped";

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{ backgroundColor: theme.colors.background, color: theme.colors.ink }}
    >
      <div
        className={
          fullBleed
            ? "flex min-h-full flex-col"
            : "flex min-h-full flex-col items-center justify-center gap-5 p-4 pt-14"
        }
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="fixed right-4 top-4 z-10 rounded-full bg-black/10 p-2 backdrop-blur"
          >
            <X size={18} />
          </button>
        )}

        {page && definition ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={page.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.3 }}
              className="flex w-full justify-center"
            >
              <definition.View
                content={page.content}
                theme={theme}
                meta={experience}
                onNext={
                  index < last
                    ? () => setIndex((n) => Math.min(last, n + 1))
                    : undefined
                }
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <p className="text-sm opacity-70">There are no pages yet.</p>
        )}
      </div>

      {/* Fixed, so it never changes the layout of full-screen pages */}
      {watermark && (
        <Link
          href="/"
          className="fixed bottom-2 left-1/2 z-10 -translate-x-1/2 text-[11px] opacity-50 transition hover:opacity-80"
        >
          Made with Unwrap
        </Link>
      )}
    </div>
  );
}
