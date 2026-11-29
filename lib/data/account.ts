import { createClient } from "@/lib/supabase/server";

export type Account = {
  credits: number;
  /** On the monthly plan right now. */
  isPro: boolean;
  planUntil: string | null;
};

export type PremiumType = { type: string; cost: number };

/** Credits and plan for the signed-in user. Falls back to a free account if anything is missing. */
export async function getAccount(): Promise<Account> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("credits, plan_until")
    .maybeSingle();

  const planUntil: string | null = data?.plan_until ?? null;
  return {
    credits: data?.credits ?? 0,
    isPro: planUntil !== null && new Date(planUntil).getTime() > Date.now(),
    planUntil,
  };
}

/** Which page types cost credits (the premium_page_types table). Empty if none. */
export async function getPremiumTypes(): Promise<PremiumType[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("premium_page_types").select("type, cost");
  return (data as PremiumType[] | null) ?? [];
}

/** Premium page types already unlocked on one experience. */
export async function getUnlocks(experienceId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("experience_unlocks")
    .select("page_type")
    .eq("experience_id", experienceId);
  return (data ?? []).map((r: { page_type: string }) => r.page_type);
}
