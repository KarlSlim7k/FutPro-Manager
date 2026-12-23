import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { describeError } from "@/lib/auth/describe-error";
import { safeInternalPath } from "@/lib/auth/safe-redirect";
import { getSupabaseEnv } from "@/lib/supabase/env";

const EMAIL_LINK_TYPES: readonly EmailOtpType[] = ["email", "signup", "recovery"];

/**
 * Destino de los enlaces de correo de Supabase (confirmación y recuperación).
 * - `code`: plantilla por defecto (PKCE); solo abre sesión en el navegador que
 *   pidió el correo, porque ahí está la cookie con el verificador.
 * - `token_hash` + `type`: plantilla personalizada; funciona en cualquier dispositivo.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = EMAIL_LINK_TYPES.find((value) => value === searchParams.get("type"));
  const next = safeInternalPath(searchParams.get("next"));

  const cookieStore = await cookies();
  const { supabaseUrl, supabasePublishableKey } = getSupabaseEnv();
  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) =>
        cookiesToSet.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options)
        ),
    },
  });

  let verified = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
    if (error) console.error("[auth/callback] Error exchanging code:", describeError(error));
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    verified = !error;
    if (error) console.error("[auth/callback] Error verifying link:", describeError(error));
  }

  if (verified) redirect(next);
  if (next === "/update-password") redirect("/update-password?error=link_invalid");
  // Supabase confirma el correo antes de enviar el `code`: aunque no se pueda abrir
  // la sesión (otro dispositivo), la cuenta ya puede entrar con su contraseña.
  redirect(`/login?error=${code ? "confirm_other_device" : "link_invalid"}`);
}
