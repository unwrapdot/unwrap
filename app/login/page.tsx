import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Heart } from "lucide-react";
import AuthForm from "@/components/auth/auth-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Sign in · Unwrap",
  robots: { index: false },
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden bg-[#F8E9E5] px-5 py-12 text-[#292724]">
      {/* soft background blobs */}
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#D99DA0]/30 blur-3xl" />
      <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-[#FCE8B8]/70 blur-3xl" />

      <Link
        href="/"
        className="relative text-xl font-bold tracking-[0.15em] text-[#654D49]"
      >
        UNWRAP
      </Link>

      {/* ---------- envelope ---------- */}
      <div className="relative w-full max-w-md pt-20 drop-shadow-xl">
        {/* back of the envelope */}
        <div className="absolute inset-x-0 bottom-0 top-20 rounded-b-3xl rounded-t-md bg-[#E6C9C4]" />

        {/* open flap */}
        <div
          className="absolute inset-x-0 top-0 h-20 bg-[#DDB8B3]"
          style={{ clipPath: "polygon(50% 0, 0 100%, 100% 100%)" }}
        />

        {/* the letter */}
        <div className="relative z-10 -mt-8 mx-5 overflow-hidden rounded-t-xl bg-[#FFFAF5] px-6 pb-28 pt-0 shadow-sm sm:px-8">
          {/* airmail stripe */}
          <div
            className="-mx-6 h-2 sm:-mx-8"
            style={{
              background:
                "repeating-linear-gradient(135deg, #D99DA0 0 10px, #FFFAF5 10px 20px, #8FA6C8 20px 30px, #FFFAF5 30px 40px)",
            }}
          />

          <div className="pt-7 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
              A letter for you
            </p>
            <h1 className="mt-2 font-serif text-3xl text-[#654D49]">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-[#827B74]">
              Open up and keep creating.
            </p>
          </div>

          <div className="mt-6">
            {/* searchParams is request data, so it must be read inside Suspense */}
            <Suspense
              fallback={
                <div className="h-64 w-full animate-pulse rounded-2xl bg-[#F4F0EB]" />
              }
            >
              <Form searchParams={searchParams} />
            </Suspense>
          </div>
        </div>

        {/* front pocket of the envelope */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 overflow-hidden rounded-b-3xl">
          <div
            className="absolute inset-0 bg-[#EBD0CB]"
            style={{ clipPath: "polygon(0 0, 50% 55%, 0 100%)" }}
          />
          <div
            className="absolute inset-0 bg-[#E9CCC7]"
            style={{ clipPath: "polygon(100% 0, 50% 55%, 100% 100%)" }}
          />
          <div
            className="absolute inset-0 bg-[#F3DFDB]"
            style={{ clipPath: "polygon(0 100%, 50% 55%, 100% 100%)" }}
          />
        </div>

        {/* wax seal */}
        <div className="pointer-events-none absolute bottom-[34px] left-1/2 z-30 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-[#B87F83] text-white shadow-md ring-4 ring-[#A96E73]/40">
          <Heart size={18} fill="currentColor" />
        </div>
      </div>

      <p className="relative text-xs text-[#A29A91]">
        Made with love, wrapped for sharing.
      </p>
    </main>
  );
}

async function Form({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <AuthForm
      next={safeNext(next)}
      initialError={error === "confirm" ? "confirm" : undefined}
    />
  );
}