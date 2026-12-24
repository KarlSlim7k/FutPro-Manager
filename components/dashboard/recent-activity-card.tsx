import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TextLink } from "@/components/ui/text-link";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { formatAuditAction } from "@/lib/labels/audit-action-labels";

export interface ActivityItem {
  id: string;
  action: string;
  createdAt: string;
  leagueName: string | null;
}

export function RecentActivityCard({
  activity,
  failed,
  showAuditLink,
}: {
  activity: ActivityItem[];
  failed: boolean;
  showAuditLink: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actividad reciente</CardTitle>
      </CardHeader>
      <CardContent>
        {failed ? (
          <p className="text-sm text-gray-700">
            No se pudo cargar la actividad reciente. Recarga la página para intentarlo de nuevo.
          </p>
        ) : activity.length === 0 ? (
          <p className="text-sm text-gray-600">Sin actividad registrada visible para tu usuario.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {activity.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
              >
                <span className="min-w-0 break-words text-gray-900">
                  {formatAuditAction(item.action)}
                </span>
                <span className="text-xs tabular-nums text-gray-600 sm:text-right">
                  {item.leagueName ? `${item.leagueName} · ` : ""}
                  {formatInstant(item.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </li>
            ))}
          </ul>
        )}
        {showAuditLink ? (
          <div className="mt-3">
            <TextLink href="/dashboard/audit" className="min-h-11 sm:min-h-0">
              Ver auditoría global
            </TextLink>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
