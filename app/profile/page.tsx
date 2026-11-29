import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccount } from "@/lib/data/account";
import ProfileForm from "@/components/profile/profile-form";
import PlanBadge from "@/components/dashboard/plan-badge";

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?next=/profile");

  const account = await getAccount();

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-semibold">Your profile</h1>
      <p className="mt-1 text-sm text-neutral-600">{data.user.email}</p>

      <div className="mt-4">
        <PlanBadge
          isPro={account.isPro}
          planUntil={account.isPro ? account.planUntil : null}
        />
      </div>

      <ProfileForm initialName={data.user.user_metadata?.display_name ?? ""} />
    </main>
  );
}