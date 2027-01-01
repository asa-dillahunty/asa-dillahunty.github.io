import { findRow, renderRow, checkUprightStrokes } from "./plateRow.ts";
import type { Line, Rectangle, Worker } from "tesseract.js";

// Jurisdiction names that fit within the length limit can look like vanity plates.
const jurisdictions = new Set(
  `ALABAMA ALASKA ARIZONA ARKANSAS COLORADO DELAWARE FLORIDA GEORGIA HAWAII
   IDAHO ILLINOIS INDIANA IOWA KANSAS KENTUCKY MAINE MARYLAND MICHIGAN
   MISSOURI MONTANA NEBRASKA NEVADA NEWYORK OHIO OKLAHOMA OREGON TENNESSEE
   TEXAS UTAH VERMONT VIRGINIA WYOMING ALBERTA MANITOBA NUNAVUT ONTARIO
   QUEBEC YUKON`.split(/\s+/),
);

type Reading = Pick<Line, "text" | "confidence" | "bbox">;

export function selectPlateText(
  lines: Reading[],
  side: number,
  row?: Rectangle,
) {
  let best: string | null = null;
  let bestScore = 0;
  for (const { text, confidence, bbox } of lines) {
    // A clipped number can still have high confidence. Retry the full crop.
    if (
      row &&
      (bbox.x0 <= row.left ||
        bbox.x1 >= row.left + row.width ||
        bbox.y0 <= row.top ||
        bbox.y1 >= row.top + row.height)
    ) {
      continue;
    }
    const value = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const height = (bbox.y1 - bbox.y0) / side;
    const offset = Math.abs((bbox.y0 + bbox.y1) / (2 * side) - 0.5);
    if (
      value.length < 2 ||
      value.length > 8 ||
      jurisdictions.has(value) ||
      confidence < 55 ||
      height < 0.065 ||
      offset > 0.28
    ) {
      continue;
    }

    // The registration is usually larger and more central than frame text.
    const score = confidence + 200 * height - 100 * offset;
    if (score > bestScore) {
      bestScore = score;
      best = value;
    }
  }
  return best;
}

// Only relax the confidence floor when independent renderings agree.
export function consensus(readings: Pick<Line, "text" | "confidence">[]) {
  const votes = new Map<string, number[]>();
  for (const { text, confidence } of readings) {
    const value = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (value.length < 3 || value.length > 8 || jurisdictions.has(value))
      continue;
    const scores = votes.get(value) ?? [];
    scores.push(confidence);
    votes.set(value, scores);
  }
  for (const [value, scores] of votes) {
    if (
      scores.length >= 2 &&
      scores.reduce((a, b) => a + b, 0) / scores.length >= 35
    )
      return value;
  }
  return null;
}

function prepareImage(crop: HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  const side = crop.width;
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot prepare plate image.");
  ctx.drawImage(crop, 0, 0);
  const image = ctx.getImageData(0, 0, side, side);
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const gray =
      0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    pixels[i] = pixels[i + 1] = pixels[i + 2] = (gray - 128) * 1.35 + 128;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export async function readPlate(crop: HTMLCanvasElement, signal: AbortSignal) {
  const { default: ocr } = await import("tesseract.js");
  signal.throwIfAborted();
  const assets = `${import.meta.env.BASE_URL}plate-ocr`;
  // Language initialization errors can arrive only via errorHandler.
  const worker = await new Promise<Worker>((resolve, reject) => {
    ocr
      .createWorker("eng", ocr.OEM.LSTM_ONLY, {
        workerPath: `${assets}/worker.min.js`,
        workerBlobURL: false,
        corePath: assets,
        langPath: assets,
        errorHandler: reject,
      })
      .then(resolve, reject);
  });

  const terminate = () => void worker.terminate();
  signal.addEventListener("abort", terminate);
  try {
    signal.throwIfAborted();
    await worker.setParameters({
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -",
      user_defined_dpi: "300",
      tessedit_pageseg_mode: ocr.PSM.SINGLE_LINE,
    });
    const detected = findRow(crop);
    if (detected) {
      const { group, height } = detected;
      const pitch =
        (group[group.length - 1].x - group[0].x) / (group.length - 1);
      const narrow = pitch / height < 0.37;
      const variants = narrow
        ? [
            [3.5, 36],
            [3.5, 50],
            [3, 70],
          ]
        : [
            [1, 36],
            [1, 50],
            [1.3, 50],
          ];
      const readings = [];
      for (const [stretch, size] of variants) {
        const { data } = await worker.recognize(
          renderRow(crop, detected, stretch, size),
        );
        readings.push({ text: data.text, confidence: data.confidence });
      }
      const winner = consensus(readings);
      if (winner) return checkUprightStrokes(winner, detected, crop);
    }
    const canvas = prepareImage(crop);
    const side = canvas.width;
    // Leave the frame and the smaller print above and below the number out.
    const left = Math.round(side * 0.05);
    const top = Math.round(side * 0.36);
    const row = { left, top, width: side - 2 * left, height: side - 2 * top };

    // Read just the number row first. An off-center plate may need the full crop.
    for (const rectangle of [row, undefined]) {
      if (!rectangle)
        await worker.setParameters({
          tessedit_pageseg_mode: ocr.PSM.SPARSE_TEXT,
        });
      const { data } = await worker.recognize(
        canvas,
        { rectangle },
        { blocks: true },
      );
      const lines = data.blocks?.flatMap((block) =>
        block.paragraphs.flatMap((paragraph) => paragraph.lines),
      );
      const suggestion = selectPlateText(lines ?? [], side, rectangle);
      if (suggestion) return suggestion;
    }
    return null;
  } finally {
    signal.removeEventListener("abort", terminate);
    terminate();
  }
}
