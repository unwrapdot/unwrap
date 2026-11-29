import Link from "next/link";

export default function PlanBadge({
  isPro,
  planUntil,
}: {
  isPro: boolean;
  planUntil: string | Date | null;
}) {
  if (isPro) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
        ★ Premium
        {planUntil && (
          <span className="font-normal text-amber-700">
            · until {new Date(planUntil).toLocaleDateString()}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
        Free plan
      </span>
      <Link
        href="/upgrade"
        className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white transition hover:bg-neutral-700"
      >
        Unlock Premium
      </Link>
    </div>
  );
}