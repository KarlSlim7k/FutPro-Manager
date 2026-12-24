import Link from "next/link";
import { Clock, BookOpen, ArrowRight } from "lucide-react";
import type { Tutorial } from "@/types/database";
import { APP_ROLE_LABELS } from "@/lib/tutorials/roles";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";

export interface TutorialCardProps {
  tutorial: Tutorial;
}

export function TutorialCard({ tutorial }: TutorialCardProps) {
  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {tutorial.target_roles.map((role) => (
            <StatusBadge
              key={role}
              variant={role === "viewer" ? "neutral" : "info"}
              className="text-xs py-0.5 px-2"
            >
              {APP_ROLE_LABELS[role] ?? role}
            </StatusBadge>
          ))}
          {tutorial.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="inline-flex rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600"
            >
              #{tag}
            </span>
          ))}
        </div>

        <CardHeader className="p-0">
          <CardTitle className="text-lg">
            <Link
              href={`/dashboard/ayuda/${tutorial.slug}`}
              className="rounded outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 hover:text-emerald-700 transition-colors"
            >
              {tutorial.title}
            </Link>
          </CardTitle>
          <CardDescription className="mt-1.5 line-clamp-2">
            {tutorial.summary}
          </CardDescription>
        </CardHeader>
      </div>

      <CardContent className="mt-4 flex items-center justify-between border-t border-gray-100 p-0 pt-3 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-gray-500" aria-hidden="true" />
          <span>{tutorial.estimated_minutes} min lectura</span>
        </div>

        <Link
          href={`/dashboard/ayuda/${tutorial.slug}`}
          className="inline-flex min-h-11 items-center gap-1 font-medium text-emerald-700 transition-colors duration-150 hover:text-emerald-800 sm:min-h-0 rounded outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Ver guía</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
