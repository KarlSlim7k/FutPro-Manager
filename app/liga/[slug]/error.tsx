"use client";

import { PublicDataError } from "@/components/public/public-data-error";

export default function LeagueError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PublicDataError onRetry={reset} />
    </main>
  );
}
