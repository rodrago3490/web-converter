import imageCompression from "browser-image-compression";

export type SupportedFormat =
  | "jpeg"
  | "jpg"
  | "png"
  | "webp"
  | "avif"
  | "gif"
  | "bmp"
  | "ico"
  | "svg"
  | "tiff";

export interface ConversionOptions {
  format: SupportedFormat;
  quality: number; // 1-100
  width?: number;
  height?: number;
  keepAspectRatio: boolean;
  stripMetadata: boolean;
}

export interface ConversionResult {
  blob: Blob;
  filename: string;
  sizeOriginal: number;
  sizeConverted: number;
  processedBy: "client" | "server";
}

const MIME_TYPES: Record<SupportedFormat, string> = {
  jpeg: "image/jpeg",
  jpg:  "image/jpeg",
  png:  "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif:  "image/gif",
  bmp:  "image/bmp",
  ico:  "image/x-icon",
  svg:  "image/svg+xml",
  tiff: "image/tiff",
};

// Formatos que requieren el backend (Sharp) para ser procesados correctamente.
// Regla: si la entrada O la salida es uno de estos → servidor.
const SERVER_FORMATS = new Set<string>(["gif", "svg", "bmp", "ico", "tiff", "tif"]);

export function needsBackend(
  inputFormat: string,
  outputFormat: SupportedFormat
): boolean {
  const normInput = inputFormat.toLowerCase().replace("jpg", "jpeg");
  return SERVER_FORMATS.has(normInput) || SERVER_FORMATS.has(outputFormat);
}

export function detectFormat(file: File): string {
  if (file.type) {
    const parts = file.type.split("/");
    if (parts[1]) {
      return parts[1]
        .replace("x-icon", "ico")
        .replace("jpeg", "jpg")
        .replace("svg+xml", "svg");
    }
  }
  return file.name.split(".").pop()?.toLowerCase() ?? "unknown";
}

export function getOutputFormats(): {
  value: SupportedFormat;
  label: string;
  server?: boolean;
}[] {
  return [
    { value: "jpeg", label: "JPEG" },
    { value: "png",  label: "PNG" },
    { value: "webp", label: "WebP" },
    { value: "avif", label: "AVIF" },
    { value: "gif",  label: "GIF",  server: true },
    { value: "bmp",  label: "BMP",  server: true },
    { value: "ico",  label: "ICO",  server: true },
    { value: "tiff", label: "TIFF", server: true },
    { value: "svg",  label: "SVG",  server: true },
  ];
}

export function supportsQuality(format: SupportedFormat): boolean {
  return ["jpeg", "jpg", "webp", "avif"].includes(format);
}

// ─── Utilidades internas ──────────────────────────────────────────────────────

async function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload  = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo cargar la imagen")); };
    img.src = url;
  });
}

function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  targetWidth?: number,
  targetHeight?: number,
  keepAspectRatio = true
): { width: number; height: number } {
  if (!targetWidth && !targetHeight) {
    return { width: originalWidth, height: originalHeight };
  }
  if (!keepAspectRatio) {
    return { width: targetWidth ?? originalWidth, height: targetHeight ?? originalHeight };
  }
  const ar = originalWidth / originalHeight;
  if (targetWidth && !targetHeight) return { width: targetWidth, height: Math.round(targetWidth / ar) };
  if (targetHeight && !targetWidth) return { width: Math.round(targetHeight * ar), height: targetHeight };
  if (targetWidth && targetHeight) {
    const scale = Math.min(targetWidth / originalWidth, targetHeight / originalHeight);
    return { width: Math.round(originalWidth * scale), height: Math.round(originalHeight * scale) };
  }
  return { width: originalWidth, height: originalHeight };
}

async function canvasToFile(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
  filename: string
): Promise<File> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => { if (b) resolve(b); else reject(new Error("Error al generar el blob del canvas")); },
      mimeType,
      quality
    );
  });
  return new File([blob], filename, { type: mimeType });
}

// ─── Conversión en cliente ────────────────────────────────────────────────────

async function convertOnClient(
  file: File,
  options: ConversionOptions
): Promise<ConversionResult> {
  const img = await loadImage(file);
  const { width, height } = calculateDimensions(
    img.naturalWidth, img.naturalHeight,
    options.width, options.height, options.keepAspectRatio
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo obtener contexto 2D del canvas");

  if (["jpeg", "jpg"].includes(options.format)) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = MIME_TYPES[options.format];
  const qualityNormalized = supportsQuality(options.format) ? options.quality / 100 : 1;
  const originalName = file.name.replace(/\.[^.]+$/, "");
  const ext = options.format === "jpeg" ? "jpg" : options.format;

  const tempFile = await canvasToFile(canvas, mimeType, qualityNormalized, `${originalName}.${ext}`);

  const compressed = await imageCompression(tempFile, {
    maxSizeMB: 999,
    initialQuality: options.quality / 100,
    useWebWorker: true,
    fileType: mimeType,
    alwaysKeepResolution: true,
    exifOrientation: options.stripMetadata ? -2 : undefined,
  });

  return {
    blob: compressed,
    filename: `${originalName}.${ext}`,
    sizeOriginal: file.size,
    sizeConverted: compressed.size,
    processedBy: "client",
  };
}

// ─── Conversión en servidor ───────────────────────────────────────────────────

async function convertOnServer(
  file: File,
  options: ConversionOptions
): Promise<ConversionResult> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("format", options.format);
  formData.append("quality", String(options.quality));
  if (options.width)  formData.append("width",  String(options.width));
  if (options.height) formData.append("height", String(options.height));
  formData.append("keepAspectRatio", String(options.keepAspectRatio));
  formData.append("stripMetadata",   String(options.stripMetadata));

  const response = await fetch("/api/convert", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    let message = `Error del servidor (${response.status})`;
    try {
      const json = await response.json();
      if (json.error) message = json.error;
    } catch { /* no-op */ }
    throw new Error(message);
  }

  const blob = await response.blob();
  const originalName = file.name.replace(/\.[^.]+$/, "");
  const ext = options.format === "jpeg" ? "jpg" : options.format;

  return {
    blob,
    filename: `${originalName}.${ext}`,
    sizeOriginal: file.size,
    sizeConverted: blob.size,
    processedBy: "server",
  };
}

// ─── Orquestadora pública ─────────────────────────────────────────────────────

export async function convertImage(
  file: File,
  options: ConversionOptions
): Promise<ConversionResult> {
  const detectedInput = detectFormat(file);
  if (needsBackend(detectedInput, options.format)) {
    return convertOnServer(file, options);
  }
  return convertOnClient(file, options);
}

// ─── Helpers de UI ────────────────────────────────────────────────────────────

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
