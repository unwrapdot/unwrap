import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import CreationDashboard from "@/components/dashboard/creation-dashboard";
import { getAccount } from "@/lib/data/account";
import { isEnded, listMyExperiences } from "@/lib/data/experiences";
import { occasions } from "@/lib/experience";
import { createClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  // The signed-in user's data is request-time, so it loads inside Suspense
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await connection(); // request-time page: never prerender (uses the current time)
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login?next=/dashboard");

  // getUser() reads the latest profile data, so a new photo shows up right away
  const [{ data: userData }, saved, account] = await Promise.all([
    supabase.auth.getUser(),
    listMyExperiences(),
    getAccount(),
  ]);

  const avatarUrl =
    (userData.user?.user_metadata?.avatar_url as string | undefined) ?? null;

  return (
    <CreationDashboard
      email={(data.claims.email as string | undefined) ?? ""}
      avatarUrl={avatarUrl}
      credits={account.credits}
      planUntil={account.isPro ? account.planUntil : null}
      creations={saved.map((e) => ({
        id: e.id,
        occasionName: occasions[e.occasion]?.name ?? e.occasion,
        recipient: e.recipient,
        status: e.status,
        slug: e.slug,
        pageCount: e.pages.length,
        updatedAt: e.updatedAt,
        expiresAt: e.keptForever ? null : e.expiresAt,
        ended: isEnded(e, account.planUntil),
      }))}
    />
  );
}