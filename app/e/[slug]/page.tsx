import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ExperienceViewer from "@/components/experience/ExperienceViewer";
import { getPublishedExperience } from "@/lib/data/experiences";

// A private gift link: keep it out of search results.
export const metadata: Metadata = {
  title: "A little something for you · Unwrap",
  robots: { index: false, follow: false },
};

export default function PublicExperiencePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FCFBF9]" />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: { params: Promise<{ slug: string }> }) {
  // Render on every request, so reading the current time is allowed.
  await connection();

  const { slug } = await params;
  const published = await getPublishedExperience(slug);
  if (!published || !published.experience.themeId) notFound();

  if (published.expired) return <Ended />;

  return (
    <ExperienceViewer
      experience={published.experience}
      watermark={published.watermark}
    />
  );
}

function Ended() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FCFBF9] px-6 text-center text-[#292724]">
      <p className="text-4xl">🎁</p>
      <h1 className="text-2xl font-semibold">This gift has ended</h1>
      <p className="max-w-xs text-sm text-[#827B74]">
        The link was only live for a little while after the occasion. Ask the
        person who sent it if they can share it again.
      </p>
      <Link
        href="/"
        className="mt-3 text-xs font-semibold text-[#A66E70] hover:underline"
      >
        Made with Unwrap
      </Link>
    </main>
  );
}
