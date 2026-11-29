import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only the pages that need a login (or redirect away from /login when signed in).
  // The landing page and public gift links (/e/...) skip this, so they don't wait on
  // a Supabase round trip.
  matcher: ["/dashboard/:path*", "/create/:path*", "/edit/:path*", "/login"],
};
