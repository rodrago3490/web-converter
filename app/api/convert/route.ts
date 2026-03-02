import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

// En App Router el body parser no se aplica a route handlers,
// el formData se lee directamente con req.formData().

// Límite de tamaño del segmento de ruta (App Router)
export const maxDuration = 60; // segundos (plan Pro de Vercel admite más)

// Tamaño máximo permitido: 20 MB
const MAX_FILE_SIZE = 20 * 1024 * 1024;

type SharpFormat =
  | "jpeg"
  | "png"
  | "webp"
  | "avif"
  | "gif"
  | "tiff"
  | "bmp"
  | "svg";

const MIME_MAP: Record<string, string> = {
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  tiff: "image/tiff",
  bmp: "image/bmp",
  ico: "image/x-icon",
  svg: "image/svg+xml",
};

function toSharpFormat(fmt: string): SharpFormat {
  const map: Record<string, SharpFormat> = {
    jpg: "jpeg",
    jpeg: "jpeg",
    png: "png",
    webp: "webp",
    avif: "avif",
    gif: "gif",
    tiff: "tiff",
    tif: "tiff",
    bmp: "bmp",
    svg: "svg",
    // ICO: Sharp no soporta ICO de salida nativamente, usamos PNG como fallback
    ico: "png",
  };
  return map[fmt] ?? "png";
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const file = formData.get("file") as File | null;
    const format = (formData.get("format") as string | null)?.toLowerCase() ?? "png";
    const quality = Math.min(100, Math.max(1, Number(formData.get("quality") ?? 85)));
    const widthRaw = formData.get("width");
    const heightRaw = formData.get("height");
    const keepAspectRatio = formData.get("keepAspectRatio") !== "false";
    const stripMetadata = formData.get("stripMetadata") !== "false";

    if (!file) {
      return NextResponse.json({ error: "No se proporcionó ningún archivo" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `El archivo supera el límite de ${MAX_FILE_SIZE / 1024 / 1024} MB` },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Crear pipeline Sharp
    let pipeline = sharp(buffer, { animated: true }); // animated:true para GIF/WebP animado

    // Obtener metadatos para calcular dimensiones
    const meta = await pipeline.metadata();
    const originalWidth = meta.width ?? 0;
    const originalHeight = meta.height ?? 0;

    // Calcular dimensiones de resize
    const targetWidth = widthRaw ? Number(widthRaw) : undefined;
    const targetHeight = heightRaw ? Number(heightRaw) : undefined;

    if (targetWidth || targetHeight) {
      pipeline = pipeline.resize({
        width: targetWidth,
        height: targetHeight,
        fit: keepAspectRatio ? "inside" : "fill",
        withoutEnlargement: false,
      });
    }

    // Strip metadata
    if (stripMetadata) {
      pipeline = pipeline.withMetadata({}) as typeof pipeline;
    }

    // Aplicar formato de salida con sus opciones de calidad
    const sharpFormat = toSharpFormat(format);

    switch (sharpFormat) {
      case "jpeg":
        pipeline = pipeline.jpeg({
          quality,
          progressive: true,
          mozjpeg: true,
        });
        break;
      case "png":
        // PNG: calidad controla el nivel de compresión (0-9 en sharp, mapeamos de 1-100)
        pipeline = pipeline.png({
          compressionLevel: Math.round((1 - quality / 100) * 9),
          adaptiveFiltering: true,
          palette: false,
        });
        break;
      case "webp":
        pipeline = pipeline.webp({ quality, effort: 6 });
        break;
      case "avif":
        pipeline = pipeline.avif({ quality, effort: 6 });
        break;
      case "gif":
        pipeline = pipeline.gif({ effort: 10 });
        break;
      case "tiff":
        pipeline = pipeline.tiff({ quality, compression: "lzw" });
        break;
      case "bmp":
        // Sharp no tiene .bmp(), convertimos a PNG sin pérdida como formato sin comprimir
        // bmp nativo en sharp no existe, usamos raw + manual encoding — fallback a png
        pipeline = pipeline.png({ compressionLevel: 0 });
        break;
      case "svg":
        // Sharp no genera SVG vectorial. Generamos un SVG que embebe la imagen como PNG base64.
        const pngBuffer = await pipeline.clone().png().toBuffer();
        const base64 = pngBuffer.toString("base64");
        const w = targetWidth ?? originalWidth;
        const h = targetHeight ?? originalHeight;
        const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <image href="data:image/png;base64,${base64}" x="0" y="0" width="${w}" height="${h}"/>
</svg>`;
        const svgBytes = new TextEncoder().encode(svgContent);
        const ext = "svg";
        const originalFilename = file.name.replace(/\.[^.]+$/, "");
        return new NextResponse(svgBytes, {
          status: 200,
          headers: {
            "Content-Type": "image/svg+xml",
            "Content-Disposition": `attachment; filename="${originalFilename}.${ext}"`,
            "Content-Length": svgBytes.length.toString(),
            "Cache-Control": "no-store",
          },
        });
    }

    const outputBuffer = await pipeline.toBuffer();
    const outputBytes = new Uint8Array(outputBuffer);

    // Determinar extensión y MIME del output final
    // (ICO se sirvió como PNG, ajustamos la extensión al formato pedido)
    const outputExt = format === "jpeg" ? "jpg" : format;
    const mimeType = MIME_MAP[format] ?? "application/octet-stream";
    const originalFilename = file.name.replace(/\.[^.]+$/, "");
    const outputFilename = `${originalFilename}.${outputExt}`;

    return new NextResponse(outputBytes, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${outputFilename}"`,
        "Content-Length": outputBytes.length.toString(),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/convert] Error:", err);
    const message =
      err instanceof Error ? err.message : "Error interno al procesar la imagen";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
