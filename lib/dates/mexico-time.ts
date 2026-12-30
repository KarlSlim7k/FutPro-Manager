import { MATCH_TIME_ZONE } from "./format-match-date";

/**
 * Conversión entre texto de calendario en hora de Ciudad de México y el
 * instante real que se guarda en la base.
 *
 * El panel nunca debe depender de la zona del servidor (UTC en producción) ni
 * de la del navegador: los campos `datetime-local` se leen y se escriben
 * siempre como hora de México. El desfase se calcula con Intl (no con -6 fijo)
 * para respetar el horario de verano de los años en que México lo aplicó.
 */

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: MATCH_TIME_ZONE,
  calendar: "gregory",
  numberingSystem: "latn",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

type WallClock = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function utcMillis({ year, month, day, hour, minute }: WallClock): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, 0, 0);
  return date.getTime();
}

/** Campos de reloj de pared en México para un instante en milisegundos. */
function wallClockInMexico(millis: number): WallClock & { second: number } {
  const values: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(new Date(millis))) {
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }
  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

/** Desfase de México respecto a UTC, en milisegundos, en ese instante (negativo al oeste). */
function mexicoOffsetMillis(millis: number): number {
  const wall = wallClockInMexico(millis);
  const wallAsUtc = utcMillis(wall) + wall.second * 1000;
  // Se descartan los milisegundos del instante para comparar a segundos exactos.
  return wallAsUtc - Math.floor(millis / 1000) * 1000;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** `true` si `value` es un día de calendario real con formato `YYYY-MM-DD`. */
export function isCalendarDay(value: string): boolean {
  const match = DAY_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(0);
  probe.setUTCFullYear(year, month - 1, day);
  return (
    probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day
  );
}

/**
 * Texto `YYYY-MM-DDTHH:mm` escrito en hora de México → instante ISO (UTC).
 * Devuelve `null` si el texto no tiene ese formato, el día no existe
 * (por ejemplo 2026-02-31) o la hora no existe en México.
 */
export function mexicoDateTimeToIso(value: string): string | null {
  const match = DATE_TIME_PATTERN.exec(value);
  if (!match) return null;

  const wall: WallClock = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };

  if (!isCalendarDay(`${match[1]}-${match[2]}-${match[3]}`)) return null;
  if (wall.hour > 23 || wall.minute > 59) return null;

  const guess = utcMillis(wall);
  // Se prueban los desfases de uno y otro lado del día para cubrir los cambios
  // de horario; sólo se aceptan los candidatos que regresan a la misma hora de pared.
  const offsets = new Set([mexicoOffsetMillis(guess - DAY_MS), mexicoOffsetMillis(guess + DAY_MS)]);
  const candidates = [...offsets]
    .map((offset) => guess - offset)
    .filter((millis) => {
      const back = wallClockInMexico(millis);
      return (
        back.year === wall.year &&
        back.month === wall.month &&
        back.day === wall.day &&
        back.hour === wall.hour &&
        back.minute === wall.minute
      );
    });

  if (candidates.length === 0) return null;
  return new Date(Math.min(...candidates)).toISOString();
}

/** Instante ISO → valor `YYYY-MM-DDTHH:mm` en hora de México para `datetime-local` ("" si no es válido). */
export function isoToMexicoDateTimeLocal(value: string | null): string {
  if (!value) return "";
  const millis = new Date(value).getTime();
  if (Number.isNaN(millis)) return "";
  const wall = wallClockInMexico(millis);
  return `${pad(wall.year, 4)}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}`;
}

/** Día de calendario `YYYY-MM-DD` en México de un instante (`null` si no es válido). */
export function getMexicoDay(value: string | Date): string | null {
  const millis = (value instanceof Date ? value : new Date(value)).getTime();
  if (Number.isNaN(millis)) return null;
  const wall = wallClockInMexico(millis);
  return `${pad(wall.year, 4)}-${pad(wall.month)}-${pad(wall.day)}`;
}

/** "Hoy" en México como `YYYY-MM-DD`. */
export function getMexicoToday(now: Date = new Date()): string {
  return getMexicoDay(now) as string;
}

/** Suma días enteros a un día de calendario `YYYY-MM-DD` sin pasar por ninguna zona horaria. */
export function addCalendarDays(day: string, days: number): string | null {
  const match = DAY_PATTERN.exec(day);
  if (!match || !isCalendarDay(day)) return null;
  const date = new Date(0);
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Primer instante (ISO) del día de México `YYYY-MM-DD`, o `null` si el día no es válido. */
export function mexicoDayStartIso(day: string): string | null {
  return mexicoDateTimeToIso(`${day}T00:00`);
}

/** Último milisegundo (ISO) del día de México `YYYY-MM-DD`, o `null` si el día no es válido. */
export function mexicoDayEndIso(day: string): string | null {
  const nextDay = addCalendarDays(day, 1);
  const nextStart = nextDay ? mexicoDayStartIso(nextDay) : null;
  if (!nextStart) return null;
  return new Date(new Date(nextStart).getTime() - 1).toISOString();
}
