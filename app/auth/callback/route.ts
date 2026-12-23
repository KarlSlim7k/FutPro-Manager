import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { describeError } from "@/lib/auth/describe-error";
import {
  ROLE_PREFERENCE_COOKIE,
  isNewAccount,
  parseRolePreference,
} from "@/lib/auth/role-preference";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Completa el perfil que creó el trigger `handle_new_auth_user`. */
async function setUpNewProfile(user: User, rolePreference: string | undefined) {
  const role = parseRolePreference(rolePreference);
  const name = user.user_metadata?.full_name ?? user.user_metadata?.name;
  const updates = {
    ...(role ? { global_role: role } : {}),
    ...(typeof name === "string" && name.trim() ? { display_name: name.trim() } : {}),
  };
  if (Object.keys(updates).length === 0) return;

  try {
    // `global_role` está protegido por trigger: solo service_role puede asignarlo.
    const { error } = await createAdminClient()
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .eq("global_role", "viewer");
    if (error) throw error;
  } catch (err) {
    // La cuenta ya existe y la sesión es válida: no se bloquea el acceso.
    console.error("[auth/callback] Error setting up profile:", describeError(err));
  }
}

/** Regreso del inicio de sesión social de Supabase (flujo PKCE). */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const cookieStore = await cookies();
  const rolePreference = cookieStore.get(ROLE_PREFERENCE_COOKIE)?.value;
  if (rolePreference) cookieStore.delete(ROLE_PREFERENCE_COOKIE);

  const code = searchParams.get("code");
  if (!code) {
    const cancelled = searchParams.get("error") === "access_denied";
    redirect(`/login?error=${cancelled ? "cancelled" : "oauth_failed"}`);
  }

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

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("[auth/callback] Error exchanging code:", describeError(error));
    redirect("/login?error=oauth_failed");
  }

  if (isNewAccount(data.user.created_at)) {
    await setUpNewProfile(data.user, rolePreference);
  }

  redirect("/dashboard");
}
