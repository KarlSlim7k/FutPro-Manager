/**
 * Formato único de fechas para las pantallas públicas.
 *
 * Los partidos se guardan como instantes reales (por ejemplo
 * `2026-09-20T12:00:00-06:00`, que la base devuelve como 18:00Z). Para que el
 * servidor (UTC), el navegador y las imágenes compartidas muestren la misma
 * hora, todo se formatea en la zona de la liga y no en la del equipo que
 * renderiza.
 */
export const MATCH_TIME_ZONE = "America/Mexico_City";

const LOCALE = "es-MX";

const rowFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: MATCH_TIME_ZONE,
});

const fullFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: MATCH_TIME_ZONE,
});

const mediumFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: MATCH_TIME_ZONE,
});

const shortDayFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  timeZone: MATCH_TIME_ZONE,
});

// Las fechas sin hora (inicio y fin de temporada) no son instantes: se leen
// como medianoche UTC y se formatean en UTC para que nunca cambien de día.
const calendarDayFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeZone: "UTC",
});

/** "dom 20 sep, 12:00 p.m." para filas de partido, quiniela e imagen social. */
export function formatMatchDateTime(value: string | null): string {
  if (!value) return "Fecha y hora no disponibles";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha y hora no disponibles";
  return rowFormatter.format(date);
}

/** "domingo, 20 de septiembre de 2026, 12:00 p.m." para el detalle del partido. */
export function formatMatchDateTimeFull(value: string | null): string {
  if (!value) return "Fecha y hora no disponibles";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha y hora no disponibles";
  return fullFormatter.format(date);
}

/** "20 sep 2026, 12:00 p.m." para registros y otros instantes con hora. */
export function formatInstantMedium(value: string): string {
  return mediumFormatter.format(new Date(value));
}

/** "20 sep" o null si no hay fecha o no es válida. */
export function formatMatchDay(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return shortDayFormatter.format(date);
}

/** "20 sep 2026" para una fecha de calendario `YYYY-MM-DD` que no se mueve de día. */
export function formatCalendarDate(value: string): string {
  const day = value.slice(0, 10);
  return calendarDayFormatter.format(new Date(`${day}T00:00:00Z`));
}
