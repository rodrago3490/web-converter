"use client";

import { useState, useCallback } from "react";
import Dropzone from "@/components/Dropzone";
import ConvertOptions from "@/components/ConvertOptions";
import DownloadButton from "@/components/DownloadButton";
import {
  ConversionOptions,
  ConversionResult,
  convertImage,
} from "@/lib/image-processor";

const defaultOptions: ConversionOptions = {
  format: "webp",
  quality: 85,
  width: undefined,
  height: undefined,
  keepAspectRatio: true,
  stripMetadata: true,
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [detectedFormat, setDetectedFormat] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [options, setOptions] = useState<ConversionOptions>(defaultOptions);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelected = useCallback((f: File, format: string) => {
    setFile(f);
    setDetectedFormat(format);
    setResult(null);
    setError(null);

    const url = URL.createObjectURL(f);
    setPreviewUrl(url);
  }, []);

  const handleConvert = useCallback(async () => {
    if (!file) return;
    setIsConverting(true);
    setError(null);
    try {
      const res = await convertImage(file, options);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido al convertir");
    } finally {
      setIsConverting(false);
    }
  }, [file, options]);

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setDetectedFormat("");
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setOptions(defaultOptions);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              ImageConverter
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">
              Convierte y optimiza imagenes en el navegador
            </p>
          </div>
          <span className="text-xs text-zinc-600 font-mono">100% local · sin servidor</span>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-4xl mx-auto px-6 py-10">
        {!file ? (
          /* === Estado inicial: dropzone === */
          <div className="flex flex-col items-center gap-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-white mb-2">
                Convierte tu imagen
              </h2>
              <p className="text-zinc-400">
                Sube una imagen y transformala al formato que necesites
              </p>
            </div>
            <div className="w-full max-w-lg">
              <Dropzone onFileSelected={handleFileSelected} />
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {["JPG", "PNG", "WebP", "AVIF", "GIF", "BMP", "ICO", "SVG", "TIFF"].map(
                (fmt) => (
                  <span
                    key={fmt}
                    className="px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-400 text-xs font-mono"
                  >
                    {fmt}
                  </span>
                )
              )}
            </div>
          </div>
        ) : (
          /* === Estado con imagen cargada === */
          <div className="flex flex-col gap-8">
            {/* Barra superior con nombre y reset */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0 text-sm">
                  🖼️
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200 truncate">{file.name}</p>
                  <p className="text-xs text-zinc-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                onClick={handleReset}
                className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700
                           text-zinc-400 hover:text-zinc-200 text-sm transition-colors"
              >
                Cambiar imagen
              </button>
            </div>

            {/* Layout de dos columnas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Columna izquierda: preview */}
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                  Vista previa
                </h3>
                {previewUrl && (
                  <div className="rounded-2xl overflow-hidden bg-zinc-800 border border-zinc-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Vista previa"
                      className="w-full h-64 object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Columna derecha: opciones */}
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                  Opciones de conversion
                </h3>
                <ConvertOptions
                  options={options}
                  detectedFormat={detectedFormat}
                  onChange={setOptions}
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Resultado o boton de conversion */}
            {result ? (
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                  Resultado
                </h3>
                <DownloadButton
                  result={result}
                  isConverting={isConverting}
                  onConvert={handleConvert}
                />
              </div>
            ) : (
              <button
                onClick={handleConvert}
                disabled={isConverting}
                className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-2xl
                           bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed
                           text-white font-semibold text-base transition-colors"
              >
                {isConverting ? (
                  <>
                    <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Convirtiendo...
                  </>
                ) : (
                  <>
                    Convertir a {options.format.toUpperCase()}
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800 px-6 py-4 mt-20">
        <div className="max-w-4xl mx-auto flex items-center justify-center">
          <p className="text-xs text-zinc-600">
            Procesamiento 100% local en tu navegador. Tus imagenes no se suben a ningun servidor.
          </p>
        </div>
      </footer>
    </div>
  );
}
