/**
 * Resumen de un error apto para logs: solo nombre, código y estado HTTP.
 * Nunca incluye `message`, `details`, `hint` ni `data`, que pueden traer
 * correos o identificadores del usuario.
 */
export function describeError(error: unknown) {
  if (!error || typeof error !== "object") {
    return { type: typeof error };
  }

  const { name, code, status, cause } = error as {
    name?: unknown;
    code?: unknown;
    status?: unknown;
    cause?: { code?: unknown } | null;
  };

  return { name, code, status, causeCode: cause?.code };
}
