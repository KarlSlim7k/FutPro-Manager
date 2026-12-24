"use client";

import Image from "next/image";
import { Shield, CheckCircle2, OctagonAlert, Printer } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { StatusBadge } from "@/components/ui/status-badge";
import { DOMINANT_FOOT_LABELS, PLAYER_REGISTRATION_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { DominantFoot } from "@/types/database";

interface PlayerCredentialCardProps {
  leagueName: string;
  seasonName: string;
  playerName: string;
  playerPhotoUrl?: string | null;
  teamName: string;
  teamLogoUrl?: string | null;
  jerseyNumber?: number | null;
  position?: string | null;
  dominantFoot?: string | null;
  status: "active" | "suspended" | "inactive" | "released" | "transferred";
  qrSvg: string;
  folioNumber: string;
}

export function PlayerCredentialCard({
  leagueName,
  seasonName,
  playerName,
  playerPhotoUrl,
  teamName,
  teamLogoUrl,
  jerseyNumber,
  position,
  dominantFoot,
  status,
  qrSvg,
  folioNumber,
}: PlayerCredentialCardProps) {
  const isSuspended = status === "suspended";
  const isActive = status === "active";

  const handlePrint = () => {
    window.print();
  };

  const footLabel = dominantFoot
    ? (DOMINANT_FOOT_LABELS[dominantFoot as DominantFoot] ?? dominantFoot)
    : "No definido";

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Credencial imprimible: conserva sus colores al imprimir. */}
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-pub-line-strong bg-pub-card text-pub-ink [print-color-adjust:exact] print:shadow-none">
        {/* Encabezado */}
        <div className="flex items-center justify-between gap-3 bg-pub-accent-strong p-4 text-pub-on-accent">
          <div className="flex min-w-0 items-center gap-2">
            <Shield className="h-6 w-6 shrink-0" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-semibold">{leagueName}</h3>
              <p className="text-xs">{seasonName} · Credencial oficial</p>
            </div>
          </div>
          {jerseyNumber != null ? (
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pub-deep font-display text-xl font-semibold tabular-nums text-pub-ink"
              aria-label={`Número ${jerseyNumber}`}
            >
              {jerseyNumber}
            </div>
          ) : null}
        </div>

        <div className="space-y-4 p-4">
          {/* Cuerpo */}
          <div className="flex items-start gap-4">
            <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-pub-line-strong bg-pub-raised">
              {playerPhotoUrl ? (
                <Image
                  src={playerPhotoUrl}
                  alt={playerName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-medium text-pub-muted">
                  Sin foto
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <span className="text-xs text-pub-muted">Futbolista</span>
                <p className="font-display text-lg font-semibold leading-tight text-pub-ink">
                  {playerName}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {teamLogoUrl && (
                  <div className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full">
                    <Image src={teamLogoUrl} alt={teamName} fill className="object-cover" unoptimized />
                  </div>
                )}
                <p className="truncate text-sm font-medium text-pub-soft">{teamName}</p>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-pub-muted">Posición</dt>
                  <dd className="capitalize text-pub-ink">{position || "No especificada"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-pub-muted">Pie dominante</dt>
                  <dd className="text-pub-ink">{footLabel}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Estatus disciplinario y QR */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-pub-line bg-pub-deep p-3">
            <div className="space-y-1.5">
              <span className="block text-xs text-pub-muted">Estatus disciplinario</span>
              {isActive ? (
                <StatusBadge tone="inverse" variant="success" className="gap-1.5 text-sm">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  Habilitado
                </StatusBadge>
              ) : isSuspended ? (
                <StatusBadge tone="inverse" variant="danger" className="gap-1.5 text-sm">
                  <OctagonAlert className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                  Suspendido
                </StatusBadge>
              ) : (
                <StatusBadge tone="inverse" variant="neutral" className="text-sm">
                  {PLAYER_REGISTRATION_STATUS_LABELS[status]}
                </StatusBadge>
              )}
              <p className="text-xs tabular-nums text-pub-muted">Folio: {folioNumber}</p>
            </div>

            {/* El QR conserva fondo claro: es lo que lo hace legible para el escáner. */}
            <div
              className="h-20 w-20 shrink-0 rounded-lg bg-pub-cal p-1.5"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          </div>

          <p className="text-center text-xs text-pub-muted">
            Sistema oficial de validación FutPro Manager
          </p>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-3 print:hidden">
        <PublicButton variant="secondary" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          Imprimir credencial
        </PublicButton>
      </div>
    </div>
  );
}
