/**
 * Códigos de Postgres que se repetirán siempre con los mismos datos: sin permiso
 * (42501), dato no válido (22…), regla de la tabla (23…) o de un disparador (P0001).
 */
export function isPermanentDatabaseError(code: string | undefined): boolean {
  return code !== undefined && (code === "42501" || code === "P0001" || /^2[23]/.test(code));
}
