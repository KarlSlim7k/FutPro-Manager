"use client";

import { PublicDataError } from "@/components/public/public-data-error";

export default function LeagueError({ reset }: { reset: () => void }) {
  return <div className="mx-auto max-w-6xl px-4 py-8"><PublicDataError onRetry={reset} /></div>;
}
