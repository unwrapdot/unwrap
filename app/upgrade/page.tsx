import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccount } from "@/lib/data/account";
import UpgradeClient from "@/components/upgrade/upgrade-client";
import { PLANS } from "@/lib/premium";

export default function UpgradePage() {
  // User data is request-time, so it loads inside Suspense
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Upgrade />
    </Suspense>
  );
}

async function Upgrade() {
  await connection(); // build this part fresh on every request (must be first)

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?next=/upgrade");

  const account = await getAccount();

  return (
    <UpgradeClient
      plans={PLANS}
      isPro={account.isPro}
      planUntil={account.isPro && account.planUntil ? String(account.planUntil) : null}
    />
  );
}