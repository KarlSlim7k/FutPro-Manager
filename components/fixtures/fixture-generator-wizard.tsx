"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, MapPin, Users, AlertTriangle, CheckCircle2, Loader2, CalendarPlus } from "lucide-react";
import {
  generateRoundRobinFixture,
  type FixtureTeam,
  type FixtureVenue,
  type GeneratedFixture,
  type GeneratedMatch,
} from "@/lib/fixtures/round-robin";
import { detectFixtureConflicts, type ScheduleConflict } from "@/lib/fixtures/detect-conflicts";
import { formatInstant } from "@/lib/dates/format-panel-date";
import { formatCount } from "@/lib/labels/plural";
import { addCalendarDays, getMexicoToday } from "@/lib/dates/mexico-time";
import { Button } from "@/components/ui/button";
import { saveGeneratedFixtureAction } from "@/app/dashboard/leagues/[slug]/seasons/[seasonSlug]/fixtures/actions";

interface FixtureGeneratorWizardProps {
  leagueSlug: string;
  seasonSlug: string;
  availableTeams: FixtureTeam[];
  availableVenues: FixtureVenue[];
}

export function FixtureGeneratorWizard({
  leagueSlug,
  seasonSlug,
  availableTeams,
  availableVenues,
}: FixtureGeneratorWizardProps) {
  const router = useRouter();

  // Step 1: Configuration state
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>(
    availableTeams.map((t) => t.id)
  );
  const [selectedVenueIds, setSelectedVenueIds] = useState<string[]>(
    availableVenues.map((v) => v.id)
  );
  const [twoLegs, setTwoLegs] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>(
    () => addCalendarDays(getMexicoToday(), 7) ?? getMexicoToday()
  );
  const [timeSlotsStr, setTimeSlotsStr] = useState<string>("09:00, 11:00, 13:00, 15:00");

  // Step 2: Generated preview state
  const [fixture, setFixture] = useState<GeneratedFixture | null>(null);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleTeam = (id: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllTeams = () => {
    if (selectedTeamIds.length === availableTeams.length) {
      setSelectedTeamIds([]);
    } else {
      setSelectedTeamIds(availableTeams.map((t) => t.id));
    }
  };

  const toggleVenue = (id: string) => {
    setSelectedVenueIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const teamsMap = new Map<string, FixtureTeam>(availableTeams.map((t) => [t.id, t]));
  const venuesMap = new Map<string, FixtureVenue>(availableVenues.map((v) => [v.id, v]));

  const handleGenerate = () => {
    setErrorMessage(null);
    const participatingTeams = availableTeams.filter((t) => selectedTeamIds.includes(t.id));
    const participatingVenues = availableVenues.filter((v) => selectedVenueIds.includes(v.id));

    if (participatingTeams.length < 2) {
      setErrorMessage("Debes seleccionar al menos 2 equipos para armar el rol de juegos.");
      return;
    }

    const timeSlots = timeSlotsStr
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{1,2}:\d{2}$/.test(s));

    const generated = generateRoundRobinFixture({
      teams: participatingTeams,
      venues: participatingVenues,
      twoLegs,
      startDate,
      timeSlots: timeSlots.length > 0 ? timeSlots : ["10:00"],
    });

    const detectedConflicts = detectFixtureConflicts(
      generated.matches,
      teamsMap,
      venuesMap,
      90
    );

    setFixture(generated);
    setConflicts(detectedConflicts);
  };

  const handleSaveFixture = async () => {
    if (!fixture) return;
    setIsSaving(true);
    setErrorMessage(null);

    const matchesToSave = fixture.matches.map((m) => ({
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      venueId: m.venueId || null,
      scheduledAt: m.scheduledTime || new Date().toISOString(),
      roundName: `Jornada ${m.round}`,
    }));

    try {
      const res = await saveGeneratedFixtureAction(leagueSlug, seasonSlug, matchesToSave);
      if (res.success) {
        setSaveSuccess(true);
        setTimeout(() => {
          router.push(`/dashboard/leagues/${leagueSlug}/matches`);
        }, 1500);
      } else {
        setErrorMessage(res.error || "No se pudo guardar el calendario.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error inesperado al guardar.";
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Group matches by round for preview
  const matchesByRound: Record<number, GeneratedMatch[]> = {};
  if (fixture) {
    fixture.matches.forEach((m) => {
      if (!matchesByRound[m.round]) {
        matchesByRound[m.round] = [];
      }
      matchesByRound[m.round].push(m);
    });
  }

  return (
    <div className="space-y-8">
      {/* Configuration Panel */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-6 text-lg font-semibold text-gray-900">Configuración</h2>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Teams selector */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-600 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gray-500" />
                Equipos participantes ({selectedTeamIds.length} de {availableTeams.length})
              </label>
              <button
                type="button"
                onClick={toggleAllTeams}
                className="min-h-11 shrink-0 whitespace-nowrap text-xs font-medium text-emerald-700 underline-offset-2 hover:text-emerald-800 hover:underline sm:min-h-8"
              >
                {selectedTeamIds.length === availableTeams.length ? "Deseleccionar todos" : "Seleccionar todos"}
              </button>
            </div>
            <div className="space-y-1.5 sm:max-h-48 sm:overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-3">
              {availableTeams.length === 0 ? (
                <p className="text-xs text-gray-600 py-2">No hay equipos registrados en la liga.</p>
              ) : (
                availableTeams.map((team) => (
                  <label
                    key={team.id}
                    className="flex min-h-11 w-full cursor-pointer select-none items-center gap-2 text-sm text-gray-700 hover:text-gray-900 sm:min-h-0"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTeamIds.includes(team.id)}
                      onChange={() => toggleTeam(team.id)}
                      className="rounded border-gray-300 bg-white text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>{team.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Venues selector */}
          <div>
            <label className="text-xs font-medium text-gray-600 flex items-center gap-1.5 mb-2">
              <MapPin className="h-4 w-4 text-gray-500" />
              Sedes disponibles ({formatCount(selectedVenueIds.length, "seleccionada", "seleccionadas")})
            </label>
            <div className="space-y-1.5 sm:max-h-48 sm:overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-3">
              {availableVenues.length === 0 ? (
                <p className="text-xs text-gray-600 py-2">No hay sedes registradas en la liga.</p>
              ) : (
                availableVenues.map((venue) => (
                  <label
                    key={venue.id}
                    className="flex min-h-11 w-full cursor-pointer select-none items-center gap-2 text-sm text-gray-700 hover:text-gray-900 sm:min-h-0"
                  >
                    <input
                      type="checkbox"
                      checked={selectedVenueIds.includes(venue.id)}
                      onChange={() => toggleVenue(venue.id)}
                      className="rounded border-gray-300 bg-white text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>{venue.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Tournament format and start date */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-600 flex items-center gap-1.5 mb-1.5">
                <Calendar className="h-4 w-4 text-gray-500" />
                Fecha de inicio de la jornada 1
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1.5">
                Modalidad del torneo
              </label>
              <div className="flex flex-wrap gap-4">
                <label className="flex min-h-11 items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name="twoLegs"
                    checked={!twoLegs}
                    onChange={() => setTwoLegs(false)}
                    className="text-emerald-700 focus:ring-emerald-700"
                  />
                  <span>1 vuelta (solo ida)</span>
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    name="twoLegs"
                    checked={twoLegs}
                    onChange={() => setTwoLegs(true)}
                    className="text-emerald-700 focus:ring-emerald-700"
                  />
                  <span>2 vueltas (ida y vuelta)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Kickoff times */}
          <div>
            <label className="text-xs font-medium text-gray-600 flex items-center gap-1.5 mb-1.5">
              <Clock className="h-4 w-4 text-gray-500" />
              Horarios rotativos por jornada
            </label>
            <input
              type="text"
              value={timeSlotsStr}
              onChange={(e) => setTimeSlotsStr(e.target.value)}
              placeholder="09:00, 11:00, 13:00, 15:00"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <p className="mt-1 text-xs text-gray-500">
              Separados por comas en formato 24 hrs. Se asignarán rotativamente a los partidos.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button type="button" onClick={handleGenerate} className="gap-2">
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Generar vista previa del calendario
          </Button>
        </div>
      </div>

      {/* Preview and Validation Panel */}
      {fixture && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200">
            <div>
              <h3 className="flex items-center gap-2 text-xl font-semibold text-gray-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
                Resumen del calendario generado
              </h3>
              <p className="mt-1 text-sm tabular-nums text-gray-600">
                {formatCount(fixture.totalRounds, "jornada programada", "jornadas programadas")} ·{" "}
                {formatCount(fixture.totalMatches, "partido", "partidos")} en total
              </p>
            </div>
            <Button
              type="button"
              disabled={isSaving || saveSuccess}
              onClick={handleSaveFixture}
              className="gap-2 px-6"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando partidos...
                </>
              ) : saveSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Calendario guardado
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar y guardar calendario
                </>
              )}
            </Button>
          </div>

          {/* Conflict warnings */}
          {conflicts.length > 0 && (
            <div className="my-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
              <div className="flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="h-4 w-4 text-amber-700 flex-shrink-0" />
                <span>
                  {conflicts.length === 1 ? "Se detectó" : "Se detectaron"}{" "}
                  {formatCount(conflicts.length, "advertencia", "advertencias")} de horario o sede
                </span>
              </div>
              <ul className="mt-2 text-xs list-disc list-inside space-y-1 text-amber-800">
                {conflicts.map((c, idx) => (
                  <li key={idx}>{c.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Rounds Grid */}
          <div className="mt-6 space-y-6">
            {Object.entries(matchesByRound).map(([roundNum, roundMatches]) => {
              const r = Number(roundNum);
              const restingTeam = fixture.restingTeamsByRound[r];

              return (
                <div key={r} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="flex items-center justify-between mb-3 border-b border-gray-200 pb-2">
                    <span className="text-sm font-semibold text-emerald-800">Jornada {r}</span>
                    {restingTeam && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                        Descansa: <strong className="font-medium text-gray-900">{restingTeam.name}</strong>
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {roundMatches.map((m, idx) => {
                      const homeTeam = teamsMap.get(m.homeTeamId)?.name || "Local";
                      const awayTeam = teamsMap.get(m.awayTeamId)?.name || "Visitante";
                      const venueName = m.venueId ? venuesMap.get(m.venueId)?.name : "Por definir";
                      const dateFormatted = m.scheduledTime
                        ? formatInstant(m.scheduledTime, {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Hora por definir";

                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-gray-200 bg-white p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-medium text-gray-900">
                            <span className="truncate max-w-[45%] text-gray-900">{homeTeam}</span>
                            <span className="px-1 font-normal text-gray-500">vs</span>
                            <span className="truncate max-w-[45%] text-gray-900 text-right">{awayTeam}</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 border-t border-gray-100 pt-1 text-xs text-gray-600">
                            <span className="flex min-w-0 items-center gap-1">
                              <MapPin className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
                              <span className="truncate">{venueName}</span>
                            </span>
                            <span className="flex items-center gap-1 tabular-nums">
                              <Clock className="h-4 w-4 text-gray-500" aria-hidden />
                              {dateFormatted}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
