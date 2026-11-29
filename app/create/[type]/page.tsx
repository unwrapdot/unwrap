import { Suspense } from "react";
import { notFound } from "next/navigation";
import Creator from "@/components/creator/creator";
import { getAccount, getPremiumTypes } from "@/lib/data/account";
import { occasions } from "@/lib/experience";

export default function CreatePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <NewExperience params={params} />
    </Suspense>
  );
}

async function NewExperience({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const occasion = occasions[type];

  // /create/banana, or an occasion that isn't released yet -> 404
  if (!occasion || !occasion.available) notFound();

  const [account, premium] = await Promise.all([getAccount(), getPremiumTypes()]);

  return (
    <Creator occasionId={occasion.id} account={account} premium={premium} unlocked={[]} />
  );
}
