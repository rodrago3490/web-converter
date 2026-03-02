"use client";

import {
  ConversionOptions,
  SupportedFormat,
  getOutputFormats,
  supportsQuality,
  needsBackend,
} from "@/lib/image-processor";

interface ConvertOptionsProps {
  options: ConversionOptions;
  detectedFormat: string;
  onChange: (options: ConversionOptions) => void;
}

export default function ConvertOptions({
  options,
  detectedFormat,
  onChange,
}: ConvertOptionsProps) {
  const formats = getOutputFormats();

  const update = (partial: Partial<ConversionOptions>) =>
    onChange({ ...options, ...partial });

  const isServerFormat = needsBackend(detectedFormat, options.format);

  return (
    <div className="flex flex-col gap-6">
      {/* Formato detectado */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-zinc-400 text-sm">Formato detectado:</span>
        <span className="px-2 py-0.5 rounded-md bg-zinc-700 text-zinc-200 text-xs font-mono uppercase">
          {detectedFormat}
        </span>
        {isServerFormat && (
          <span className="px-2 py-0.5 rounded-md bg-violet-500/20 border border-violet-500/30 text-violet-400 text-xs">
            via servidor
          </span>
        )}
      </div>

      {/* Formato de salida */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-zinc-300">
          Convertir a
        </label>
        <div className="flex flex-wrap gap-2">
          {formats.map((f) => {
            const isSelected = options.format === f.value;
            return (
              <button
                key={f.value}
                onClick={() => update({ format: f.value as SupportedFormat })}
                className={`relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isSelected
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                }`}
              >
                {f.label}
                {f.server && (
                  <span
                    className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-500"
                    title="Procesado en servidor"
                  />
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-zinc-600 flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-violet-500 flex-shrink-0" />
          Estos formatos se procesan en el servidor (Sharp)
        </p>
      </div>

      {/* Nota informativa para SVG */}
      {options.format === "svg" && (
        <div className="px-3 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs leading-relaxed">
          El SVG generado embebe la imagen rasterizada. No es tracing vectorial,
          pero el archivo es escalable y editable.
        </div>
      )}

      {/* Calidad (solo para formatos con pérdida) */}
      {supportsQuality(options.format) && (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-zinc-300">Calidad</label>
            <span className="text-sm text-zinc-400 font-mono">{options.quality}%</span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            value={options.quality}
            onChange={(e) => update({ quality: Number(e.target.value) })}
            className="w-full accent-blue-500 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-zinc-600">
            <span>Menor peso</span>
            <span>Mayor calidad</span>
          </div>
        </div>
      )}

      {/* Redimensionar */}
      <div className="flex flex-col gap-3">
        <label className="text-sm font-medium text-zinc-300">
          Redimensionar{" "}
          <span className="text-zinc-500 font-normal">(opcional)</span>
        </label>

        <div className="flex gap-3">
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-xs text-zinc-500">Ancho (px)</label>
            <input
              type="number"
              placeholder="Auto"
              value={options.width ?? ""}
              min={1}
              onChange={(e) =>
                update({ width: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm
                         placeholder-zinc-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-xs text-zinc-500">Alto (px)</label>
            <input
              type="number"
              placeholder="Auto"
              value={options.height ?? ""}
              min={1}
              onChange={(e) =>
                update({ height: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm
                         placeholder-zinc-600 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Mantener aspect ratio */}
        <label className="flex items-center gap-2 cursor-pointer group">
          <div
            onClick={() => update({ keepAspectRatio: !options.keepAspectRatio })}
            className={`w-10 h-5 rounded-full transition-colors relative ${
              options.keepAspectRatio ? "bg-blue-600" : "bg-zinc-700"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                options.keepAspectRatio ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </div>
          <span className="text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors">
            Mantener proporcion (aspect ratio)
          </span>
        </label>
      </div>

      {/* Strip metadata */}
      <label className="flex items-center gap-2 cursor-pointer group">
        <div
          onClick={() => update({ stripMetadata: !options.stripMetadata })}
          className={`w-10 h-5 rounded-full transition-colors relative ${
            options.stripMetadata ? "bg-blue-600" : "bg-zinc-700"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
              options.stripMetadata ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </div>
        <span className="text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors">
          Eliminar metadatos (EXIF, GPS, etc.)
        </span>
      </label>
    </div>
  );
}
