"use client";

import { ConversionResult, formatBytes } from "@/lib/image-processor";

interface DownloadButtonProps {
  result: ConversionResult;
  isConverting: boolean;
  onConvert: () => void;
}

export default function DownloadButton({
  result,
  isConverting,
  onConvert,
}: DownloadButtonProps) {
  const handleDownload = () => {
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const savings =
    result.sizeOriginal > 0
      ? Math.round(
          ((result.sizeOriginal - result.sizeConverted) / result.sizeOriginal) * 100
        )
      : 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col items-center gap-1 px-3 py-3 rounded-xl bg-zinc-800">
          <span className="text-xs text-zinc-500">Original</span>
          <span className="text-sm font-semibold text-zinc-200">
            {formatBytes(result.sizeOriginal)}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-3 rounded-xl bg-zinc-800">
          <span className="text-xs text-zinc-500">Convertido</span>
          <span className="text-sm font-semibold text-zinc-200">
            {formatBytes(result.sizeConverted)}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-3 rounded-xl bg-zinc-800">
          <span className="text-xs text-zinc-500">Diferencia</span>
          <span
            className={`text-sm font-semibold ${
              savings > 0
                ? "text-green-400"
                : savings < 0
                ? "text-red-400"
                : "text-zinc-400"
            }`}
          >
            {savings > 0
              ? `-${savings}%`
              : savings < 0
              ? `+${Math.abs(savings)}%`
              : "0%"}
          </span>
        </div>
      </div>

      {/* Indicador de procesamiento */}
      <div className="flex items-center gap-1.5">
        <span
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
            result.processedBy === "server" ? "bg-violet-400" : "bg-emerald-400"
          }`}
        />
        <span className="text-xs text-zinc-500">
          {result.processedBy === "server"
            ? "Procesado en servidor (Sharp)"
            : "Procesado en navegador"}
        </span>
      </div>

      {/* Botones */}
      <div className="flex gap-3">
        <button
          onClick={onConvert}
          disabled={isConverting}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                     bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed
                     text-zinc-200 font-medium transition-colors text-sm"
        >
          {isConverting ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-zinc-400 border-t-transparent animate-spin" />
              Convirtiendo...
            </>
          ) : (
            "Reconvertir"
          )}
        </button>

        <button
          onClick={handleDownload}
          disabled={isConverting}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                     bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed
                     text-white font-semibold transition-colors text-sm"
        >
          Descargar
          <span className="text-blue-200 font-mono text-xs">
            .{result.filename.split(".").pop()}
          </span>
        </button>
      </div>
    </div>
  );
}
