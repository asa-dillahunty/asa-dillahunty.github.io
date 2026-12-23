import { useEffect, useRef, useState } from "react";
import type { Area } from "react-easy-crop";
import { encodeCrop, renderCrop } from "./encodeCrop";

interface Preview {
  crop: Area;
  quality: number;
  blob: Blob;
  url: string;
}

// Only the most recent waiting job matters while the browser finishes a
// previous decode or encode. Both jobs handle their own errors.
function createQueue() {
  type Job = () => Promise<void>;
  let next: Job | undefined;
  let running = false;

  return async (job: Job) => {
    next = job;
    if (running) return;
    running = true;
    try {
      while (next) {
        const run = next;
        next = undefined;
        await run();
      }
    } finally {
      running = false;
    }
  };
}

export function usePhotoPreview(
  file: File | null,
  crop: Area | null,
  rotation: number,
  quality: number,
) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failure, setFailure] = useState<Area | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [square, setSquare] = useState<{
    crop: Area;
    canvas: HTMLCanvasElement;
  } | null>(null);
  const [enqueue] = useState(createQueue);
  const urls = useRef(new Set<string>());

  // Keep the displayed URL alive until React has replaced its image.
  useEffect(() => {
    const owned = urls.current;
    return () => {
      for (const url of owned) URL.revokeObjectURL(url);
      owned.clear();
    };
  }, [file]);

  useEffect(() => {
    for (const url of urls.current) {
      if (url !== preview?.url) {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
      }
    }
  }, [preview]);

  // A quality change can reuse the pixels, even during a slow source decode.
  useEffect(() => {
    if (!file || !crop) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pixels: HTMLCanvasElement | undefined;
    const timer = window.setTimeout(() => {
      void enqueue(async () => {
        if (signal.aborted) return;
        try {
          const canvas = await renderCrop(file, crop, rotation, signal);
          if (signal.aborted) canvas.width = canvas.height = 0;
          else {
            pixels = canvas;
            setSquare({ crop, canvas });
          }
        } catch {
          if (!signal.aborted) setFailure(crop);
        }
      });
    }, 80);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      if (pixels) pixels.width = pixels.height = 0;
    };
  }, [file, crop, rotation, attempt, enqueue]);

  useEffect(() => {
    if (!crop || square?.crop !== crop || !square.canvas.width) return;
    let canceled = false;
    // Canvas encoding cannot be interrupted. Skip superseded requests before
    // they reach toBlob, and check again after each asynchronous step.
    void enqueue(async () => {
      if (canceled) return;
      let url: string | undefined;
      try {
        const blob = await encodeCrop(square.canvas, quality);
        if (canceled) return;
        url = URL.createObjectURL(blob);
        const image = new Image();
        image.src = url;
        await image.decode();
        if (canceled) return;
        urls.current.add(url);
        setFailure(null);
        setPreview({ crop, quality, blob, url });
        url = undefined;
      } catch {
        if (!canceled) setFailure(crop);
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    });
    return () => {
      canceled = true;
    };
  }, [crop, square, quality, enqueue]);

  const failed = !!crop && failure === crop;
  const displayed = preview?.crop === crop && !failed ? preview : null;
  return {
    displayed,
    cropCanvas: displayed && square?.crop === crop ? square.canvas : null,
    busy: !!crop && !failed && displayed?.quality !== quality,
    failed,
    retry() {
      setFailure(null);
      setAttempt((value) => value + 1);
    },
    clear() {
      setPreview(null);
      setSquare(null);
      setFailure(null);
    },
  };
}
