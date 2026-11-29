import { Suspense } from "react";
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
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login?next=/dashboard");

  const [saved, account] = await Promise.all([listMyExperiences(), getAccount()]);


  return (
    <CreationDashboard
      email={(data.claims.email as string | undefined) ?? ""}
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
