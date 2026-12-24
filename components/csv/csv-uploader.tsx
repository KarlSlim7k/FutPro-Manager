"use client";

import { useState } from "react";
import { Upload, Download, AlertCircle, CheckCircle2, FileText, Loader2 } from "lucide-react";
import { formatCount } from "@/lib/labels/plural";

type CsvUploaderProps = {
  title: string;
  description: string;
  templateFileName: string;
  templateCsvContent: string;
  onImport: (content: string) => Promise<{ success: boolean; importedCount: number; errors: string[] }>;
  onSuccess?: () => void;
};

export function CsvUploader({
  title,
  description,
  templateFileName,
  templateCsvContent,
  onImport,
  onSuccess,
}: CsvUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [csvContent, setCsvContent] = useState<string>("");
  const [previewLines, setPreviewLines] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    importedCount: number;
    errors: string[];
  } | null>(null);

  const handleDownloadTemplate = () => {
    const blob = new Blob([templateCsvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", templateFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvContent(text);
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      setPreviewLines(lines.slice(0, 5));
    };
    reader.readAsText(selectedFile);
  };

  const handleExecuteImport = async () => {
    if (!csvContent) return;
    setIsProcessing(true);
    setImportResult(null);

    try {
      const res = await onImport(csvContent);
      setImportResult(res);
      if (res.success && onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error inesperado al importar";
      setImportResult({
        success: false,
        importedCount: 0,
        errors: [msg],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-sm sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-gray-900">
            <Upload className="h-4 w-4 text-gray-500" aria-hidden />
            {title}
          </h2>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 transition-colors duration-150 sm:h-9 hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
        >
          <Download className="h-4 w-4 text-gray-600" aria-hidden />
          Descargar plantilla (.csv)
        </button>
      </div>

      <div className="mt-6">
        <label className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-6 text-center cursor-pointer transition-colors hover:border-emerald-700 hover:bg-white">
          <FileText className="mb-2 h-5 w-5 text-gray-500" aria-hidden />
          <span className="text-sm font-medium text-gray-900">
            {file ? file.name : "Haz clic para seleccionar o arrastra tu archivo CSV"}
          </span>
          <span className="text-xs text-gray-600 mt-1">Formato admitido: CSV separado por comas</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {previewLines.length > 0 && (
        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="mb-2 text-xs font-medium text-gray-600">
            Vista previa del encabezado y las primeras filas ({formatCount(previewLines.length, "fila", "filas")})
          </p>
          <pre className="text-xs font-mono text-gray-800 overflow-x-auto whitespace-pre-wrap p-2 rounded border border-gray-200 bg-white">
            {previewLines.join("\n")}
          </pre>
        </div>
      )}

      {importResult && (
        <div
          role={importResult.success ? "status" : "alert"}
          className={`mt-4 rounded-lg p-4 border ${
            importResult.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {importResult.success ? (
              <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-700" aria-hidden />
            ) : (
              <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-700" aria-hidden />
            )}
            <p className="text-sm font-medium">
              {importResult.success
                ? `Importación completada: ${formatCount(importResult.importedCount, "elemento registrado", "elementos registrados")}.`
                : "Hubo inconsistencias en el archivo CSV:"}
            </p>
          </div>
          {importResult.errors.length > 0 && (
            <ul className="mt-2 text-xs list-disc list-inside space-y-1 text-red-800 max-h-40 overflow-y-auto">
              {importResult.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          disabled={!file || isProcessing}
          onClick={handleExecuteImport}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Procesando archivo...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" aria-hidden />
              Procesar e importar
            </>
          )}
        </button>
      </div>
    </div>
  );
}
