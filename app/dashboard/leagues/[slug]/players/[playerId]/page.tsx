import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SectionLinkList } from "@/components/teams/section-link-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ExternalTextLink } from "@/components/ui/external-text-link";
import { PageHeader } from "@/components/ui/page-header";
import { createClient } from "@/lib/supabase/server";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { EntityImagePreview } from "@/components/media/entity-image-preview";
import { EntityImageUploadForm } from "@/components/media/entity-image-upload-form";
import { updatePlayerPhotoAction } from "@/app/dashboard/leagues/[slug]/players/[playerId]/media/actions";
import type { DominantFoot, League, Player } from "@/types/database";
import { formatCalendarDay } from "@/lib/dates/format-panel-date";
import { PLAYER_STATUS_LABELS } from "@/lib/labels/status-labels";

type LeagueSummary = Pick<League, "id" | "name" | "slug">;
type PlayerDetail = Pick<
  Player,
  "id" | "full_name" | "status" | "birth_date" | "photo_url" | "preferred_position" | "dominant_foot"
>;

interface PlayerDetailPageProps {
  params: Promise<{ slug: string; playerId: string }>;
}

const dominantFootLabels: Record<DominantFoot, string> = {
  left: "Izquierdo",
  right: "Derecho",
  both: "Ambos",
};

function formatBirthDate(date: string | null) {
  if (!date) {
    return "No definida";
  }

  return formatCalendarDay(date, { dateStyle: "long" });
}

export default async function PlayerDetailPage({ params }: PlayerDetailPageProps) {
  const { slug, playerId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (leagueError) {
    throw leagueError;
  }

  if (!leagueData) {
    notFound();
  }

  const league = leagueData as LeagueSummary;

  const { data: playerData, error: playerError } = await supabase
    .from("players")
    .select("id, full_name, status, birth_date, photo_url, preferred_position, dominant_foot")
    .eq("league_id", league.id)
    .eq("id", playerId)
    .maybeSingle();

  if (playerError) {
    throw playerError;
  }

  if (!playerData) {
    notFound();
  }

  const player = playerData as PlayerDetail;
  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: league.id });

  return (
    <section className="space-y-6">
      <PageHeader
        backHref={`/dashboard/leagues/${league.slug}/players`}
        backLabel="Volver a jugadores"
        title={player.full_name}
        description={
          <>
            Liga: <span className="font-medium text-gray-900">{league.name}</span>
          </>
        }
        action={
          permissions.canManagePlayers ? (
            <Link
              href={`/dashboard/leagues/${league.slug}/players/${player.id}/edit`}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
            >
              Editar jugador
            </Link>
          ) : null
        }
      />

      <SectionLinkList
        label="Secciones del jugador"
        links={[
          {
            href: `/dashboard/leagues/${league.slug}/players/${player.id}/registrations`,
            label: "Registros en equipos y temporadas",
            description: "Movimientos del jugador",
          },
          {
            href: `/dashboard/leagues/${league.slug}/teams`,
            label: "Plantillas por equipo",
            description: "Equipos de la liga y sus plantillas",
          },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Ficha del jugador</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Eyebrow>Nombre completo</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{player.full_name}</p>
          </div>
          <div>
            <Eyebrow>Estado</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{PLAYER_STATUS_LABELS[player.status]}</p>
          </div>
          <div>
            <Eyebrow>Fecha de nacimiento</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{formatBirthDate(player.birth_date)}</p>
          </div>
          <div>
            <Eyebrow>Posición preferida</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">{player.preferred_position || "No definida"}</p>
          </div>
          <div>
            <Eyebrow>Perfil dominante</Eyebrow>
            <p className="mt-1 text-sm text-gray-900">
              {player.dominant_foot ? dominantFootLabels[player.dominant_foot] : "No definido"}
            </p>
          </div>
          {player.photo_url ? (
            <div>
              <Eyebrow>Foto</Eyebrow>
              <p className="mt-1 text-sm text-gray-900">
                <ExternalTextLink href={player.photo_url} className="font-medium">
                  Ver foto
                </ExternalTextLink>
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card><CardHeader><CardTitle>Foto de jugador</CardTitle></CardHeader><CardContent className="space-y-4">
        <EntityImagePreview imageUrl={player.photo_url} alt={`Foto de ${player.full_name}`} label="Foto" />
        {permissions.canManagePlayers ? (
          <EntityImageUploadForm
            action={updatePlayerPhotoAction.bind(null, league.slug, player.id)}
            helpText="Permitidos: JPG, PNG, WEBP. Máximo: 3 MB."
            buttonText="Actualizar foto"
            accept="image/jpeg,image/png,image/webp"
          />
        ) : null}
      </CardContent></Card>
    </section>
  );
}
