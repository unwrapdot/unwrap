"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export type AuthState = { error?: string; message?: string } | undefined;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The public address of your site. Set NEXT_PUBLIC_SITE_URL in production. */
async function getOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  // In production never trust the request's Host header: an attacker could make the
  // emailed login links point to their own site. Set NEXT_PUBLIC_SITE_URL instead.
  if (process.env.NODE_ENV === "production") return "";

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : "";
}

export async function signIn(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!EMAIL.test(email) || !password) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error:
          "Please confirm your email first. Check your inbox for the link.",
      };
    }
    return { error: "That email and password don't match." };
  }

  redirect(next);
}

export async function signUp(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const next = safeNext(formData.get("next"));

  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) {
    return { error: "Use a password with at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Those passwords don't match." };
  }

  const origin = await getOrigin();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return {
        error:
          "Too many emails sent for now. Please wait a while and try again.",
      };
    }
    if (error.code === "weak_password") {
      return {
        error: "That password is too easy to guess. Try a stronger one.",
      };
    }
    console.error("signUp failed:", error.code, error.status, error.message);
    return { error: "We couldn't create that account. Try again in a moment." };
  }

  // Email already has a confirmed account: Supabase sends no email
  // and returns a user with an empty identities list.
  if (data.user && data.user.identities?.length === 0) {
    return { error: "That email already has an account. Try signing in." };
  }

  // With email confirmation on, there's no session yet.
  if (!data.session) {
    return {
      message:
        "Check your email for a link to confirm your account. If you don't see it, you may already have an account, so try signing in.",
    };
  }

  redirect(next);
}

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const origin = await getOrigin();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    console.error("google sign-in failed:", error?.message);
    redirect("/login?error=oauth");
  }

  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}