"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { detectFormat } from "@/lib/image-processor";

interface DropzoneProps {
  onFileSelected: (file: File, detectedFormat: string) => void;
}

export default function Dropzone({ onFileSelected }: DropzoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;
      const file = acceptedFiles[0];
      const format = detectFormat(file);
      onFileSelected(file, format);
    },
    [onFileSelected]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/*": [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".avif",
        ".gif",
        ".bmp",
        ".ico",
        ".tiff",
        ".tif",
        ".svg",
      ],
    },
  });

  return (
    <div
      {...getRootProps()}
      className={`
        relative flex flex-col items-center justify-center
        w-full min-h-[220px] rounded-2xl border-2 border-dashed
        cursor-pointer transition-all duration-200 select-none
        ${
          isDragReject
            ? "border-red-500 bg-red-500/10"
            : isDragActive
            ? "border-blue-500 bg-blue-500/10 scale-[1.01]"
            : "border-zinc-700 bg-zinc-900 hover:border-zinc-500 hover:bg-zinc-800"
        }
      `}
    >
      <input {...getInputProps()} />

      <div className="flex flex-col items-center gap-3 px-6 py-8 text-center pointer-events-none">
        <div
          className={`text-5xl transition-transform duration-200 ${
            isDragActive ? "scale-110" : ""
          }`}
        >
          {isDragReject ? "🚫" : isDragActive ? "📂" : "🖼️"}
        </div>

        {isDragReject ? (
          <p className="text-red-400 font-medium">Formato no soportado</p>
        ) : isDragActive ? (
          <p className="text-blue-400 font-medium">Suelta la imagen aqui</p>
        ) : (
          <>
            <p className="text-zinc-200 font-semibold text-lg">
              Arrastra una imagen aqui
            </p>
            <p className="text-zinc-500 text-sm">
              o haz clic para seleccionar un archivo
            </p>
            <p className="text-zinc-600 text-xs mt-1">
              JPG, PNG, WebP, AVIF, GIF, BMP, ICO, SVG, TIFF
            </p>
          </>
        )}
      </div>
    </div>
  );
}
