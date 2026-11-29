import type { PageDefinition } from "@/lib/experience";
import { countdownPage } from "./pages/countdown";
import { letterPage } from "./pages/letter";
import { wrappedPage } from "./pages/wrapped";

/**
 * Every page type the site knows about.
 * To add a new one (a game, a photo gallery...): build it in ./pages,
 * add it here, then list its id under an occasion in lib/experience.ts.
 */
export const pageTypes: Record<string, PageDefinition<unknown>> = {
  countdown: countdownPage,
  letter: letterPage,
  wrapped: wrappedPage,
};
