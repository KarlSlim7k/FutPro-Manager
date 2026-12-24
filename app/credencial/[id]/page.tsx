
import { CheckCircle2, OctagonAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { generatePlayerQrSvg } from "@/lib/id-card/player-id-token";
import { SITE_URL } from "@/lib/site";
import { BrandLockup } from "@/components/ui/brand-icon";
import { PublicShell } from "@/components/public/public-shell";
import { PlayerCredentialCard } from "@/components/id-card/player-credential-card";
import type { Player, Team, Season, League, PlayerTeamRegistration } from "@/types/database";

type CredentialRegistration = Pick<PlayerTeamRegistration, "id" | "jersey_number" | "registered_at"> & {
  status: PlayerTeamRegistration["status"] | "suspended";
  players: Pick<Player, "id" | "full_name" | "photo_url" | "preferred_position" | "dominant_foot" | "status">;
  teams: Pick<Team, "id" | "name" | "logo_url" | "slug">;
  seasons: Pick<Season, "id" | "name" | "slug">;
  leagues: Pick<League, "id" | "name" | "slug">;
};

interface CredentialPageProps {
  params: Promise<{ id: string }>;
}

export const metadata = {
  title: "Validación de Credencial Digital · FutPro Manager",
  description: "Verificación oficial de identidad deportiva y habilitación disciplinaria de futbolistas.",
};

export default async function CredentialVerificationPage({ params }: CredentialPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Query registration by ID
  const { data: registration, error: regError } = await supabase
    .from("player_team_registrations")
    .select(`
      id,
      jersey_number,
      status,
      registered_at,
      players!inner (
        id,
        full_name,
        photo_url,
        preferred_position,
        dominant_foot,
        status
      ),
      teams!inner (
        id,
        name,
        logo_url,
        slug
      ),
      seasons!inner (
        id,
        name,
        slug
      ),
      leagues!inner (
        id,
        name,
        slug
      )
    `)
    .eq("id", id)
    .returns<CredentialRegistration[]>()
    .maybeSingle();

  if (regError || !registration) {
    return (
      <PublicShell footer={false}>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
          <BrandLockup className="self-start" />
          <div className="w-full rounded-2xl border border-pub-line bg-pub-card p-6 text-center">
            <OctagonAlert className="mx-auto mb-3 h-10 w-10 text-pub-bad" strokeWidth={1.5} aria-hidden />
            <h1 className="font-display text-2xl font-medium text-pub-ink">Credencial no válida</h1>
            <p className="mt-2 text-sm leading-6 text-pub-soft">
              El código o folio escaneado no corresponde a ningún registro oficial activo en FutPro Manager.
            </p>
          </div>
        </main>
      </PublicShell>
    );
  }

  const player = registration.players;
  const team = registration.teams;
  const season = registration.seasons;
  const league = registration.leagues;

  // Determine disciplinary status: player is active if both player and registration are active
  const isSuspended = registration.status === "suspended" || player.status === "suspended";
  const displayStatus = isSuspended ? "suspended" : registration.status;

  const verificationUrl = `${SITE_URL}/credencial/${registration.id}`;
  const qrSvg = await generatePlayerQrSvg(verificationUrl);

  const folioNumber = `FUT-${registration.id.slice(0, 8).toUpperCase()}`;

  return (
    <PublicShell footer={false}>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="space-y-6">
          <div className="print:hidden">
            <BrandLockup />
          </div>

          {/* Indicador de verificación en vivo (anti fraude) */}
          <div className="rounded-2xl border border-pub-line bg-pub-card p-4 text-center">
            <h1
              className={`flex items-center justify-center gap-2 font-display text-xl font-medium ${
                !isSuspended ? "text-pub-accent" : "text-pub-bad"
              }`}
            >
              {!isSuspended ? (
                <>
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} aria-hidden />
                  <span>Habilitado para jugar</span>
                </>
              ) : (
                <>
                  <OctagonAlert className="h-6 w-6" strokeWidth={1.5} aria-hidden />
                  <span>Inhabilitado / suspendido</span>
                </>
              )}
            </h1>
            <p className="mt-1 text-sm text-pub-muted">
              Verificado en tiempo real con el servidor de la liga.
            </p>
          </div>

          {/* Credencial digital */}
          <PlayerCredentialCard
            leagueName={league.name}
            seasonName={season.name}
            playerName={player.full_name}
            playerPhotoUrl={player.photo_url}
            teamName={team.name}
            teamLogoUrl={team.logo_url}
            jerseyNumber={registration.jersey_number}
            position={player.preferred_position}
            dominantFoot={player.dominant_foot}
            status={displayStatus}
            qrSvg={qrSvg}
            folioNumber={folioNumber}
          />
        </div>
      </main>
    </PublicShell>
  );
}
