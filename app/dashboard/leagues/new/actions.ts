"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifyLeagueCreationLimit } from "@/lib/billing/plan-limits";
import { createClient } from "@/lib/supabase/server";
import { createAuditLog } from "@/lib/audit/create-audit-log";

type Field = "name" | "slug" | "description" | "city" | "state" | "region" | "country";

type State = {
  values: Record<Field, string>;
  fieldErrors: Partial<Record<Field, string>>;
  formError: string | null;
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function mapError(code?: string, message?: string) {
  if (code === "23505") return "Ya existe una liga con esa dirección web. Elige otra.";
  if (code === "42501" || message?.toLowerCase().includes("permission denied"))
    return "No tienes permisos para crear ligas.";
  return "No se pudo crear la liga. Inténtalo nuevamente.";
}

export async function createLeagueAction(
  _prev: State,
  formData: FormData
): Promise<State> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const values: Record<Field, string> = {
    name: String(formData.get("name") ?? "").trim(),
    slug: String(formData.get("slug") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    state: String(formData.get("state") ?? "").trim(),
    region: String(formData.get("region") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
  };

  const fieldErrors: Partial<Record<Field, string>> = {};

  if (!values.name) fieldErrors.name = "El nombre es obligatorio.";
  if (!values.slug) {
    fieldErrors.slug = "La dirección web es obligatoria.";
  } else if (!SLUG_PATTERN.test(values.slug)) {
    fieldErrors.slug = "Usa minúsculas sin acentos, números y guiones entre palabras (por ejemplo, liga-municipal-perote).";
  }
  if (!values.country) fieldErrors.country = "El país es obligatorio.";

  if (Object.keys(fieldErrors).length > 0) return { values, fieldErrors, formError: null };

  const planLimitCheck = await verifyLeagueCreationLimit(supabase, user.id);
  if (!planLimitCheck.allowed) {
    return {
      values,
      fieldErrors: {},
      formError: planLimitCheck.message ?? "Límite de ligas alcanzado en tu plan.",
    };
  }

  const { data: insertedLeague, error } = await supabase
    .from("leagues")
    .insert({
      name: values.name,
      slug: values.slug,
      description: values.description || null,
      city: values.city || null,
      state: values.state || null,
      region: values.region || null,
      country: values.country,
      is_public: false,
      status: "draft",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) return { values, fieldErrors: {}, formError: mapError(error.code, error.message) };

  await createAuditLog({
    supabase,
    actorId: user.id,
    leagueId: insertedLeague?.id ?? null,
    action: "league.created",
    entityType: "league",
    entityId: insertedLeague?.id ?? null,
    metadata: { slug: values.slug, name: values.name },
  });

  revalidatePath("/dashboard/leagues");
  redirect(`/dashboard/leagues/${values.slug}`);
}
