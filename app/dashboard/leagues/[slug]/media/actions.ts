"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAuditLog } from "@/lib/audit/create-audit-log";
import { uploadEntityImage, sanitizeFileName } from "@/lib/media/upload-media";
import { getLeaguePermissions } from "@/lib/permissions/league-permissions";
import { createClient } from "@/lib/supabase/server";

type UploadState = { success: boolean; message: string | null };

const LOGO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function updateLeagueLogoAction(
  leagueSlug: string,
  _state: UploadState,
  formData: FormData
): Promise<UploadState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: league } = await supabase.from("leagues").select("id, slug").eq("slug", leagueSlug).maybeSingle();
  if (!league) return { success: false, message: "Liga no encontrada." };

  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: league.id });
  if (!permissions.canManageLeague) return { success: false, message: "No tienes permisos para actualizar el logo." };

  const file = formData.get("image");
  if (!(file instanceof File)) return { success: false, message: "Archivo inválido." };

  const safe = sanitizeFileName(file.name);
  const path = `leagues/${league.id}/league/logo/${Date.now()}-${safe}`;
  const upload = await uploadEntityImage({
    supabase, file, bucket: "league-media", path, leagueId: league.id, uploadedBy: user.id,
    entityType: "league", entityId: league.id, maxSizeBytes: 2 * 1024 * 1024, allowedMimeTypes: LOGO_MIME_TYPES,
  });
  if (!upload.success) return upload;

  const { error } = await supabase.from("leagues").update({ logo_url: upload.publicUrl }).eq("id", league.id);
  if (error) return { success: false, message: "Se subió el archivo, pero no se pudo actualizar la liga." };

  await createAuditLog({ supabase, actorId: user.id, leagueId: league.id, action: "media.league_logo_updated", entityType: "league", entityId: league.id, metadata: { bucket: "league-media", path: upload.path, mime_type: upload.mimeType, size_bytes: upload.sizeBytes } });

  revalidatePath(`/dashboard/leagues/${league.slug}`);
  revalidatePath(`/dashboard/leagues`);
  revalidatePath(`/liga/${league.slug}`);
  revalidatePath(`/liga/${league.slug}/standings`);
  return { success: true, message: "Logo de liga actualizado correctamente." };
}

export type CleanupMediaState = { success: boolean; message: string | null; cleanedCount?: number };

const PAGE_SIZE = 1000;

/**
 * Lee todas las filas por páginas. Avanza según lo recibido y termina solo con una
 * página vacía: la API puede devolver menos filas de las pedidas sin haber acabado.
 */
async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: { code?: string; message: string } | null }>
) {
  const rows: T[] = [];
  for (;;) {
    const from = rows.length;
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) return { data: null, error };
    if (!data?.length) return { data: rows, error: null };
    rows.push(...data);
  }
}

/**
 * Elimina archivos huérfanos: uploads de la liga cuya ruta ya no referencia
 * ningún logo/foto actual (logos reemplazados o entidades eliminadas).
 * Solo considera archivos con más de 24h para no interferir con subidas en curso.
 */
export async function cleanupOrphanMediaAction(
  leagueSlug: string,
  _state: CleanupMediaState
): Promise<CleanupMediaState> {
  void _state;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: league } = await supabase.from("leagues").select("id, slug, logo_url").eq("slug", leagueSlug).maybeSingle();
  if (!league) return { success: false, message: "Liga no encontrada." };

  const permissions = await getLeaguePermissions({ supabase, userId: user.id, leagueId: league.id });
  if (!permissions.canManageLeague) return { success: false, message: "No tienes permisos para borrar archivos." };

  const graceCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Solo logos y fotos: la galería no la referencia ninguna entidad y no debe borrarse aquí
  const [uploadsResult, teamsResult, playersResult] = await Promise.all([
    supabase
      .from("media_uploads")
      .select("id, bucket, path, created_at")
      .eq("league_id", league.id)
      .in("entity_type", ["league", "team", "player"])
      .lt("created_at", graceCutoff),
    fetchAllRows((from, to) =>
      supabase.from("teams").select("logo_url").eq("league_id", league.id).order("id").range(from, to)
    ),
    fetchAllRows((from, to) =>
      supabase.from("players").select("photo_url").eq("league_id", league.id).order("id").range(from, to)
    ),
  ]);

  // Sin saber qué está en uso no se borra nada
  const loadError = uploadsResult.error ?? teamsResult.error ?? playersResult.error;
  if (loadError) {
    console.error("Archivos sin usar: no se pudo revisar el uso", {
      code: loadError.code,
      message: loadError.message,
    });
    return { success: false, message: "No se pudo revisar qué archivos están en uso. No se borró nada." };
  }

  const uploads = uploadsResult.data;
  const teams = teamsResult.data;
  const players = playersResult.data;

  const referenced = new Set<string>();
  const liveUrls = [
    league.logo_url as string | null,
    ...(teams ?? []).map((t) => t.logo_url as string | null),
    ...(players ?? []).map((p) => p.photo_url as string | null),
  ];
  for (const url of liveUrls) {
    if (url) referenced.add(url);
  }

  const orphans = (uploads ?? []).filter((u) => {
    const path = u.path as string;
    for (const url of referenced) {
      if (url.endsWith(path)) return false;
    }
    return true;
  });

  let cleanedCount = 0;
  for (const orphan of orphans) {
    const bucket = orphan.bucket as string;
    const path = orphan.path as string;
    // Borrado físico best-effort; si falla se conserva el registro
    const { error: storageError } = await supabase.storage.from(bucket).remove([path]);
    if (storageError) continue;
    const { error: rowError } = await supabase.from("media_uploads").delete().eq("id", orphan.id);
    if (!rowError) cleanedCount += 1;
  }

  await createAuditLog({
    supabase,
    actorId: user.id,
    leagueId: league.id,
    action: "media.orphans_cleaned",
    entityType: "league",
    entityId: league.id,
    metadata: { candidates: orphans.length, cleaned_count: cleanedCount, league_slug: leagueSlug },
  });

  revalidatePath(`/dashboard/leagues/${league.slug}`);
  return {
    success: true,
    message:
      cleanedCount === 0
        ? "No hay archivos sin usar para borrar."
        : `Archivos sin usar borrados: ${cleanedCount}.`,
    cleanedCount,
  };
}

export type BatchUploadState = {
  success: boolean;
  message: string | null;
  uploadedCount?: number;
  totalCount?: number;
};

export async function uploadBatchLeagueMediaAction(
  leagueSlug: string,
  _state: BatchUploadState,
  formData: FormData
): Promise<BatchUploadState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: league } = await supabase
    .from("leagues")
    .select("id, slug")
    .eq("slug", leagueSlug)
    .maybeSingle();
  if (!league) return { success: false, message: "Liga no encontrada." };

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });
  if (!permissions.canManageLeague) {
    return { success: false, message: "No tienes permisos para subir archivos a la liga." };
  }

  const files = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (files.length === 0) {
    return { success: false, message: "Selecciona al menos un archivo de imagen válido." };
  }

  // Cota anti-abuso: máximo 10 archivos por request (además del bodySizeLimit 4mb).
  if (files.length > 10) {
    return { success: false, message: "Máximo 10 archivos por subida." };
  }

  const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSizeBytes = 4 * 1024 * 1024; // 4 MB por imagen
  let uploadedCount = 0;
  const uploadedPaths: string[] = [];

  for (const file of files) {
    if (!allowedMimeTypes.includes(file.type) || file.size > maxSizeBytes) {
      continue;
    }
    const safe = sanitizeFileName(file.name);
    const path = `leagues/${league.id}/gallery/${Date.now()}-${safe}`;
    const upload = await uploadEntityImage({
      supabase,
      file,
      bucket: "league-media",
      path,
      leagueId: league.id,
      uploadedBy: user.id,
      entityType: "league_gallery",
      entityId: league.id,
      maxSizeBytes,
      allowedMimeTypes,
    });
    if (upload.success) {
      uploadedCount++;
      uploadedPaths.push(upload.path);
    }
  }

  if (uploadedCount > 0) {
    await createAuditLog({
      supabase,
      actorId: user.id,
      leagueId: league.id,
      action: "media.batch_uploaded",
      entityType: "league",
      entityId: league.id,
      metadata: {
        total_files: files.length,
        uploaded_count: uploadedCount,
        paths: uploadedPaths,
      },
    });
  }

  revalidatePath(`/dashboard/leagues/${league.slug}/media`);
  revalidatePath(`/dashboard/leagues/${league.slug}`);

  return {
    success: uploadedCount > 0,
    message:
      uploadedCount === files.length
        ? `Archivos subidos: ${uploadedCount}.`
        : uploadedCount > 0
        ? `Se subieron ${uploadedCount} de ${files.length} archivos. Algunos fueron omitidos por formato o tamaño.`
        : "No se pudo subir ningún archivo. Verifica que sean imágenes JPG, PNG o WebP menores a 4 MB.",
    uploadedCount,
    totalCount: files.length,
  };
}

export type DeleteMediaState = { success: boolean; message: string | null };

export async function deleteMediaUploadAction(
  leagueSlug: string,
  mediaId: string
): Promise<DeleteMediaState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: league } = await supabase
    .from("leagues")
    .select("id, slug")
    .eq("slug", leagueSlug)
    .maybeSingle();
  if (!league) return { success: false, message: "Liga no encontrada." };

  const permissions = await getLeaguePermissions({
    supabase,
    userId: user.id,
    leagueId: league.id,
  });
  if (!permissions.canManageLeague) {
    return { success: false, message: "No tienes permisos para eliminar archivos de la liga." };
  }

  const { data: mediaRow } = await supabase
    .from("media_uploads")
    .select("id, bucket, path, entity_type")
    .eq("id", mediaId)
    .eq("league_id", league.id)
    .maybeSingle();

  if (!mediaRow) {
    return { success: false, message: "Archivo multimedia no encontrado." };
  }

  // Borrado de storage: si falla, no borrar la fila (evita borrado fantasma).
  const { error: storageError } = await supabase.storage.from(mediaRow.bucket).remove([mediaRow.path]);
  if (storageError && !storageError.message?.toLowerCase().includes("not found")) {
    return { success: false, message: "No se pudo eliminar el archivo del almacenamiento." };
  }

  // Borrado de base de datos
  const { error } = await supabase.from("media_uploads").delete().eq("id", mediaId);
  if (error) {
    return { success: false, message: "No se pudo eliminar el registro multimedia." };
  }

  await createAuditLog({
    supabase,
    actorId: user.id,
    leagueId: league.id,
    action: "media.deleted",
    entityType: "league",
    entityId: league.id,
    metadata: {
      media_id: mediaId,
      path: mediaRow.path,
      entity_type: mediaRow.entity_type,
    },
  });

  revalidatePath(`/dashboard/leagues/${league.slug}/media`);
  return { success: true, message: "Archivo eliminado correctamente." };
}
