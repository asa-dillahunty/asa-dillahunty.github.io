export async function toJpeg(file: File): Promise<Blob> {
  const header = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return file;
  }

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    const { heicTo } = await import("heic-to");
    return heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
  }

  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the photo.");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob?.type === "image/jpeg") resolve(blob);
          else reject(new Error("Could not convert the photo to JPEG."));
        },
        "image/jpeg",
        0.92,
      );
    });
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
