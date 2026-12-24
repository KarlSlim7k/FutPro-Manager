import type { MatchOfficialRole } from "@/types/database";

export type OfficialFeeTariff = Record<MatchOfficialRole, number>;

export const DEFAULT_REFEREE_TARIFF: OfficialFeeTariff = {
  head_referee: 400, // $400 MXN
  first_assistant: 250, // $250 MXN
  second_assistant: 250, // $250 MXN
  fourth_official: 150, // $150 MXN
};

/** Un partido cuenta como arbitrado si está finalizado o en juego. */
export function isRefereedStatus(status: string): boolean {
  return status === "completed" || status === "in_progress";
}

export type RefereeMatchAssignment = {
  matchId: string;
  roundName?: string | null;
  scheduledAt: string;
  status: string;
  role: MatchOfficialRole;
  homeTeamName: string;
  awayTeamName: string;
  /** Importe de referencia según la tarifa; solo es estimación, no un pago. */
  feeAmount: number;
  /** true si el partido cuenta en el importe estimado (finalizado o en juego). */
  counted: boolean;
};

export type RefereeEarningsSummary = {
  /** Partidos asignados, jugados o no. */
  totalMatches: number;
  /** Partidos finalizados o en juego. */
  refereedMatches: number;
  /** Suma estimada con la tarifa de referencia de los partidos arbitrados. */
  estimatedTotal: number;
  assignments: RefereeMatchAssignment[];
};

export function calculateRefereeEarnings({
  assignments,
  customTariff = DEFAULT_REFEREE_TARIFF,
}: {
  assignments: Array<{
    matchId: string;
    roundName?: string | null;
    scheduledAt: string;
    status: string;
    role: MatchOfficialRole;
    homeTeamName: string;
    awayTeamName: string;
    customFee?: number;
  }>;
  customTariff?: OfficialFeeTariff;
}): RefereeEarningsSummary {
  let estimated = 0;
  let refereed = 0;

  const calculatedAssignments: RefereeMatchAssignment[] = assignments.map((item) => {
    const fee = item.customFee ?? (customTariff[item.role] || 300);
    const counted = isRefereedStatus(item.status);

    if (counted) {
      estimated += fee;
      refereed += 1;
    }

    return {
      matchId: item.matchId,
      roundName: item.roundName,
      scheduledAt: item.scheduledAt,
      status: item.status,
      role: item.role,
      homeTeamName: item.homeTeamName,
      awayTeamName: item.awayTeamName,
      feeAmount: fee,
      counted,
    };
  });

  return {
    totalMatches: assignments.length,
    refereedMatches: refereed,
    estimatedTotal: estimated,
    assignments: calculatedAssignments,
  };
}
