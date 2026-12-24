"use client";

import { useActionState, useRef, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/labels/plural";
import type { BatchUploadState } from "@/app/dashboard/leagues/[slug]/media/actions";

interface MultiImageUploadFormProps {
  action: (state: BatchUploadState, formData: FormData) => Promise<BatchUploadState>;
  helpText?: string;
  buttonText?: string;
}

export function MultiImageUploadForm({
  action,
  helpText = "Formatos JPG, PNG o WebP. Máx. 4 MB por imagen.",
  buttonText = "Subir imágenes",
}: MultiImageUploadFormProps) {
  const [state, formAction, pending] = useActionState(action, {
    success: false,
    message: null,
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<Array<{ name: string; size: number; url: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Combinar archivos nuevos sin duplicados por nombre y tamaño
    setSelectedFiles((prev) => {
      const combined = [...prev];
      for (const f of files) {
        if (!combined.some((item) => item.name === f.name && item.size === f.size)) {
          combined.push(f);
        }
      }
      return combined;
    });

    const newPreviews = files.map((f) => ({
      name: f.name,
      size: f.size,
      url: URL.createObjectURL(f),
    }));

    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => {
      const item = prev[index];
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((_, i) => i !== index);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClearAll = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setSelectedFiles([]);
    setPreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <form
      action={async (formData) => {
        // Limpiar images y agregar explícitamente los archivos seleccionados actuales
        formData.delete("images");
        for (const file of selectedFiles) {
          formData.append("images", file);
        }
        await formAction(formData);
        if (state.success) {
          handleClearAll();
        }
      }}
      className="space-y-4"
    >
      <div className="space-y-1">
        <label htmlFor="multi-image-input" className="block text-sm font-medium text-gray-700">
          Seleccionar una o más imágenes
        </label>
        <input
          id="multi-image-input"
          ref={fileInputRef}
          type="file"
          name="images"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFilesChange}
          className="block w-full text-sm text-gray-700 touch-manipulation file:mr-3 file:min-h-[44px] file:rounded-md file:border-0 file:bg-gray-100 file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-200 active:file:bg-gray-300"
        />
        <p className="text-xs text-gray-500">{helpText}</p>
      </div>

      {previews.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-gray-700">
            <span>{formatCount(previews.length, "archivo seleccionado", "archivos seleccionados")}</span>
            <button
              type="button"
              onClick={handleClearAll}
              className="min-h-[44px] py-2 text-red-600 hover:text-red-700 hover:underline touch-manipulation"
            >
              Quitar todos
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {previews.map((preview, index) => (
              <div
                key={`${preview.name}-${index}`}
                className="group relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-1 text-center shadow-sm"
              >
                <div className="relative h-24 w-full overflow-hidden rounded bg-white">
                  <Image
                    src={preview.url}
                    alt={preview.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 20vw"
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <p className="mt-1 truncate px-1 text-xs font-medium text-gray-800" title={preview.name}>
                  {preview.name}
                </p>
                <p className="text-xs tabular-nums text-gray-600">{(preview.size / 1024).toFixed(0)} KB</p>

                <button
                  type="button"
                  onClick={() => handleRemoveFile(index)}
                  aria-label={`Quitar imagen ${preview.name}`}
                  className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg bg-black/60 p-1 text-white opacity-90 transition-colors duration-150 hover:bg-black active:bg-black/80 touch-manipulation group-hover:opacity-100 sm:h-8 sm:w-8"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" className="min-h-[44px] touch-manipulation text-sm" disabled={pending || selectedFiles.length === 0}>
          {pending
            ? `Subiendo ${formatCount(selectedFiles.length, "imagen", "imágenes")}...`
            : selectedFiles.length > 0
            ? `${buttonText} (${selectedFiles.length})`
            : buttonText}
        </Button>
      </div>

      {state.message ? (
        <p
          role="status"
          className={`text-sm ${state.success ? "text-emerald-700 font-medium" : "text-red-700"}`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
