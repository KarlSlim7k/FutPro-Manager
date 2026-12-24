"use server";

import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

export interface AdminUserRow {
  id: string;
  email: string | null;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  global_role: AppRole;
  /** Ausente o null en versiones viejas del RPC: es "desconocido", no "activo". */
  is_suspended?: boolean | null;
  created_at: string;
  last_sign_in_at: string | null;
  league_memberships: number;
}

export async function listUsersViaRpcAction(params: {
  role?: AppRole;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ users: AdminUserRow[]; error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { users: [], error: "No autenticado." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.global_role !== "super_admin") {
    return { users: [], error: "Solo un superadministrador puede listar usuarios." };
  }

  // p_suspended va explicito (null = sin filtro): con los 5 argumentos solo coincide
  // la sobrecarga actual de admin_list_users. Con 4 argumentos PostgREST no puede
  // elegir entre la version vieja (4 parametros) y la nueva (5, con default).
  const { data, error } = await supabase.rpc("admin_list_users", {
    p_role: params.role ?? null,
    p_search: params.search ?? null,
    p_limit: params.limit ?? 200,
    p_offset: params.offset ?? 0,
    p_suspended: null,
  });

  if (error) {
    // Solo codigo y mensaje: nunca correos ni datos de usuarios.
    console.error("[admin_list_users] fallo el RPC", {
      code: error.code,
      message: error.message,
    });
    return { users: [], error: error.message };
  }

  return { users: (data ?? []) as AdminUserRow[], error: null };
}
