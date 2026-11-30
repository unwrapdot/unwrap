import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Crown, LogOut, Sparkles } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getAccount } from "@/lib/data/account";
import { signOut } from "@/app/auth/actions";
import ProfileForm from "@/components/profile/profile-form";

const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

export default function ProfilePage() {
  // User data is request-time, so it loads inside Suspense
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  await connection(); // request-time page: never prerender (uses the current time)
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/login?next=/profile");

  const account = await getAccount();
  const meta = user.user_metadata ?? {};

  return (
    <main className="min-h-screen bg-[#FCFBF9] text-[#292724]">
      {/* TOP BAR */}
      <header className="border-b border-[#EFEEEB] bg-[#FCFBF9]/95">
        <div className="mx-auto flex h-[68px] max-w-[760px] items-center justify-between px-5 md:px-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#77736F] transition hover:text-[#292724]"
          >
            <ArrowLeft size={15} /> Back to dashboard
          </Link>
          <span className="text-[22px] font-black tracking-[-1.5px]">
            unwrap<span className="text-[#D99DA0]">.</span>
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[760px] space-y-5 px-5 pb-24 pt-10 md:px-8 md:pt-14">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[2px] text-[#AAA39B]">
            Account
          </p>
          <h1 className="text-[30px] font-semibold tracking-[-1.2px] md:text-[38px]">
            Your profile
          </h1>
        </div>

        {/* PROFILE DETAILS (photo + names) */}
        <ProfileForm
          userId={user.id}
          email={user.email ?? ""}
          initialFirstName={(meta.first_name as string | undefined) ?? ""}
          initialLastName={(meta.last_name as string | undefined) ?? ""}
          initialAvatarUrl={(meta.avatar_url as string | undefined) ?? null}
        />

        {/* CURRENT PLAN */}
        <section className="rounded-[20px] border border-[#EFEEEA] bg-white p-6 md:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold">Current plan</h2>
            {account.isPro ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF0D9] px-3 py-1.5 text-[11px] font-bold text-[#946A12]">
                <Crown size={12} /> Premium
              </span>
            ) : (
              <span className="rounded-full bg-[#F4F0EB] px-3 py-1.5 text-[11px] font-bold text-[#9B958E]">
                Free plan
              </span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-4">
            <div className="rounded-[14px] bg-[#FCFBF9] p-4">
              <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">
                Credits
              </dt>
              <dd className="mt-1 text-[24px] font-semibold tracking-[-0.5px]">
                {account.credits}
              </dd>
            </div>
            <div className="rounded-[14px] bg-[#FCFBF9] p-4">
              <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-[#AAA39B]">
                {account.isPro ? "Renews / ends" : "Status"}
              </dt>
              <dd className="mt-1 text-[15px] font-semibold">
                {account.isPro && account.planUntil
                  ? formatDate(account.planUntil)
                  : "Not premium"}
              </dd>
            </div>
          </dl>

          {!account.isPro && (
            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-[14px] border border-[#F0E4E1] bg-[#F9EEEE] p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[14px] font-semibold text-[#513D3C]">
                  Unlock Premium
                </p>
                <p className="mt-0.5 text-[12px] leading-5 text-[#927D7A]">
                  Get more from every experience you create.
                </p>
              </div>
              <Link
                href="/upgrade"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#292724] px-5 py-2.5 text-[12px] font-semibold text-white transition hover:bg-black"
              >
                <Sparkles size={13} /> Upgrade
              </Link>
            </div>
          )}
        </section>

        {/* SIGN OUT */}
        <section className="rounded-[20px] border border-[#EFEEEA] bg-white p-6 md:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-semibold">Sign out</h2>
              <p className="mt-0.5 text-[12px] text-[#9B958E]">
                You can sign back in any time.
              </p>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full border border-[#EAE5DF] px-4 py-2 text-[12px] font-semibold text-[#514C46] transition hover:bg-[#F4F0EB]"
              >
                <LogOut size={13} /> Sign out
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}