export const ROLE_PREFERENCE_COOKIE = "futpro_role_preference";

const SELECTABLE_ROLES = ["league_admin", "team_admin", "referee", "viewer"] as const;
export type SelectableRole = (typeof SELECTABLE_ROLES)[number];

/** La cookie la escribe el navegador: solo se aceptan roles elegibles al registrarse. */
export function parseRolePreference(value: string | null | undefined): SelectableRole | null {
  return SELECTABLE_ROLES.find((role) => role === value) ?? null;
}

const NEW_ACCOUNT_WINDOW_MS = 15 * 60 * 1000;

/**
 * El rol elegido solo aplica a cuentas recién creadas. Una cuenta existente que
 * entra con Google desde "Registrarme" conserva el rol que ya tenía.
 */
export function isNewAccount(createdAt: string | undefined, now = Date.now()): boolean {
  const created = Date.parse(createdAt ?? "");
  return Number.isFinite(created) && now - created < NEW_ACCOUNT_WINDOW_MS;
}
