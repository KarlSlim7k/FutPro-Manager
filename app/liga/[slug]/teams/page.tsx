import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { PublicLeagueHeader } from "@/components/public/public-league-header";
import { PublicNav } from "@/components/public/public-nav";
import { PublicBreadcrumbs } from "@/components/public/public-breadcrumbs";
import { TeamCrest } from "@/components/public/team-crest";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicLeagueBySlug } from "@/lib/leagues/get-public-league";
import { TEAM_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { Team } from "@/types/database";

export const revalidate = 60;

type TeamItem = Pick<Team, "id" | "name" | "slug" | "status" | "logo_url">;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const league = await getPublicLeagueBySlug(slug);
  if (!league) return { title: "No encontrado | FutPro Manager" };
  const title = `Equipos - ${league.name} | FutPro Manager`;
  const description = `Listado de equipos de ${league.name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "es_MX",
      siteName: "FutPro Manager",
      images: [{ url: "/og/futpro-manager.jpg", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og/futpro-manager.jpg"],
    },
  };
}

export default async function PublicTeamsPage({ params }: Props) {
  const { slug } = await params;
  const league = await getPublicLeagueBySlug(slug);

  if (!league) notFound();

  const supabase = createPublicClient();

  const { data: teamsData } = await supabase
    .from("teams")
    .select("id, name, slug, status, logo_url")
    .eq("league_id", league.id)
    .neq("status", "archived")
    .order("name", { ascending: true });

  const teams = (teamsData ?? []) as TeamItem[];

  return (
    <main className="w-full">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-0 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PublicLeagueHeader league={league} />
        <PublicNav leagueSlug={league.slug} />
        <PublicBreadcrumbs
          items={[
            { label: league.name, href: `/liga/${league.slug}` },
            { label: "Equipos" },
          ]}
        />

        {teams.length === 0 ? (
          <EmptyState
            tone="inverse"
            title="Sin equipos registrados"
            description="Esta liga aún no tiene equipos públicos disponibles."
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/liga/${league.slug}/teams/${team.slug}`}
                  className="pub-focus group flex min-h-16 items-center justify-between gap-3 rounded-xl border border-pub-line bg-pub-card p-3 transition-colors duration-150 hover:bg-pub-raised"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <TeamCrest name={team.name} logoUrl={team.logo_url} size="md" />
                    <span className="truncate font-medium text-pub-ink">{team.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {/* Solo se avisa de los estados distintos de activo. */}
                    {team.status !== "active" ? (
                      <StatusBadge tone="inverse" variant="neutral">
                        {TEAM_STATUS_LABELS[team.status]}
                      </StatusBadge>
                    ) : null}
                    <ChevronRight
                      className="h-5 w-5 text-pub-muted transition-colors duration-150 group-hover:text-pub-ink"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
