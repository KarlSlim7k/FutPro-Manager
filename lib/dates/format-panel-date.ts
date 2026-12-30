import { MATCH_TIME_ZONE } from "./format-match-date";

const LOCALE = "es-MX";

/**
 * Formatea un instante (con hora) en la zona de la liga, con las mismas
 * opciones que cada pantalla del panel ya usaba. Sustituye a
 * `new Intl.DateTimeFormat("es-MX", opts).format(new Date(value))`, que usaba
 * la zona del servidor o del navegador.
 */
export function formatInstant(
  value: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions
): string {
  if (value === null || value === undefined || value === "") {
    return "Fecha y hora no disponibles";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Fecha y hora no disponibles";
  }
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: MATCH_TIME_ZONE }).format(date);
}

/**
 * Formatea una fecha de calendario `YYYY-MM-DD` (temporadas, nacimiento,
 * disponibilidad) con las opciones indicadas. No es un instante: se lee como
 * medianoche UTC y se formatea en UTC para que nunca cambie de día.
 */
export function formatCalendarDay(value: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" }).format(
    new Date(`${value.slice(0, 10)}T00:00:00Z`)
  );
}
