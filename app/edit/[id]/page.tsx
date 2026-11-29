import { Suspense } from "react";
import { notFound } from "next/navigation";
import Creator from "@/components/creator/creator";
import { getAccount, getPremiumTypes, getUnlocks } from "@/lib/data/account";
import { getMyExperience } from "@/lib/data/experiences";
import { occasions } from "@/lib/experience";

export default function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // params and the signed-in user are request data, so load them inside Suspense
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // None of these depend on each other, so fetch them together (one wait, not four)
  const [saved, account, premium, unlocked] = await Promise.all([
    getMyExperience(id),
    getAccount(),
    getPremiumTypes(),
    getUnlocks(id),
  ]);
  const occasion = saved ? occasions[saved.occasion] : undefined;

  // Not yours, doesn't exist, or its occasion was retired -> 404
  if (!saved || !occasion) notFound();

  return (
    <Creator
      occasionId={occasion.id}
      initial={saved}
      account={account}
      premium={premium}
      unlocked={unlocked}
    />
  );
}
