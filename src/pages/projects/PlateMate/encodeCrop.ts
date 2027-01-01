import type { Area } from "react-easy-crop";
import { decodePhoto } from "./photoSource";

const maxSide = 768;

export async function renderCrop(
  file: File,
  crop: Area,
  rotation: number,
  signal: AbortSignal,
): Promise<HTMLCanvasElement> {
  const bitmap = await decodePhoto(file, signal);
  try {
    signal.throwIfAborted();
    const side = Math.min(maxSide, crop.width);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Cannot draw crop.");

    context.fillStyle = "white";
    context.fillRect(0, 0, side, side);
    context.imageSmoothingQuality = "high";

    // Map the rotated source directly into the small output canvas.
    const scale = side / crop.width;
    context.scale(scale, scale);
    context.translate(-crop.x, -crop.y);
    const swap = rotation % 180 !== 0;
    context.translate(
      (swap ? bitmap.height : bitmap.width) / 2,
      (swap ? bitmap.width : bitmap.height) / 2,
    );
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    return canvas;
  } finally {
    bitmap.close();
  }
}

export function encodeCrop(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === "image/jpeg" && blob.size > 0) resolve(blob);
        else reject(new Error("Cannot encode JPEG."));
      },
      "image/jpeg",
      quality / 100,
    );
  });
}
