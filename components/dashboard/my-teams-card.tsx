import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";

export interface MyTeamItem {
  id: string;
  name: string;
  slug: string;
  role: string;
  leagueSlug: string;
}

const LINK_CLASS = "min-h-11 sm:min-h-0";

function roleLabel(role: string) {
  if (role === "team_admin") return "Administrador de equipo";
  if (role === "coach") return "Cuerpo técnico";
  return "Solo consulta";
}

export function MyTeamsCard({
  teams,
  failed,
  className,
}: {
  teams: MyTeamItem[];
  failed: boolean;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle>Mis equipos</CardTitle>
        <TextLink href="/dashboard/teams" className={LINK_CLASS}>
          Ver equipos
        </TextLink>
      </CardHeader>
      <CardContent>
        {failed ? (
          <p className="text-sm text-gray-700">
            No se pudieron cargar tus equipos. Recarga la página para intentarlo de nuevo.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => {
              const base = `/dashboard/leagues/${team.leagueSlug}/teams/${team.slug}`;
              return (
                <li
                  key={team.id}
                  className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-3"
                >
                  <div>
                    <span className="font-medium text-gray-900">{team.name}</span>
                    <span className="mt-1 block text-xs text-gray-600">{roleLabel(team.role)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 text-sm">
                    <TextLink href={base} className={LINK_CLASS}>
                      Detalle
                    </TextLink>
                    <TextLink href={`${base}/roster`} className={LINK_CLASS}>
                      Plantilla
                    </TextLink>
                    <TextLink href={`${base}/staff`} className={LINK_CLASS}>
                      Cuerpo técnico
                    </TextLink>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
