const maxPreviewEdge = 1536;

export async function decodePhoto(file: File, signal: AbortSignal) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (error) {
    signal.throwIfAborted();
    if (
      !/\.(heic|heif)$/i.test(file.name) &&
      !/^image\/hei[cf]/i.test(file.type)
    ) {
      throw error;
    }
    const { heicTo } = await import("heic-to");
    signal.throwIfAborted();
    return heicTo({ blob: file, type: "bitmap" });
  }
}

export interface PhotoSource {
  file: File;
  width: number;
  height: number;
}

export async function drawPhotoPreview(
  file: File,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<PhotoSource> {
  const bitmap = await decodePhoto(file, signal);
  try {
    signal.throwIfAborted();
    const { width, height } = bitmap;
    const scale = Math.min(1, maxPreviewEdge / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Cannot draw photo preview.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { file, width, height };
  } finally {
    bitmap.close();
  }
}
