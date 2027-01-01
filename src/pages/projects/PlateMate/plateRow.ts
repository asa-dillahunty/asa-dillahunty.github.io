interface Glyph {
  x: number;
  y: number;
  w: number;
  h: number;
  strength: number;
}

// Compare each pixel to its neighborhood so headlights and shadows don't
// force one brightness threshold across the whole plate.
function localContrast(pixels: Uint8ClampedArray, side: number) {
  const stride = side + 1;
  const sums = new Int32Array(stride * stride);
  const gray = new Uint8Array(side * side);
  for (let y = 0; y < side; y++) {
    let sum = 0;
    for (let x = 0; x < side; x++) {
      const i = y * side + x;
      gray[i] = (pixels[4 * i] + 2 * pixels[4 * i + 1] + pixels[4 * i + 2]) / 4;
      sum += gray[i];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + sum;
    }
  }
  const contrast = new Int16Array(gray.length);
  const r = Math.round(side * 0.032);
  for (let y = 0; y < side; y++) {
    const top = Math.max(0, y - r),
      bottom = Math.min(side, y + r + 1);
    for (let x = 0; x < side; x++) {
      const left = Math.max(0, x - r),
        right = Math.min(side, x + r + 1);
      const sum =
        sums[bottom * stride + right] -
        sums[top * stride + right] -
        sums[bottom * stride + left] +
        sums[top * stride + left];
      contrast[y * side + x] =
        gray[y * side + x] - sum / ((right - left) * (bottom - top));
    }
  }
  return contrast;
}

// Flood fill connected strokes and discard shapes unlikely to be letters.
function glyphs(contrast: Int16Array, side: number, polarity: number) {
  const mask = new Uint8Array(contrast.length);
  for (let i = 0; i < mask.length; i++)
    mask[i] = Number(contrast[i] * polarity > 16);
  const queue = new Int32Array(mask.length);
  const letters: Glyph[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start]) continue;
    mask[start] = 0;
    queue[0] = start;
    let strength = 0;
    let count = 1,
      left = side,
      right = 0,
      top = side,
      bottom = 0;
    for (let j = 0; j < count; j++) {
      const i = queue[j],
        x = i % side,
        y = Math.floor(i / side);
      strength += polarity * contrast[i];
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (const neighbor of [
        x ? i - 1 : -1,
        x + 1 < side ? i + 1 : -1,
        i - side,
        i + side,
      ]) {
        if (mask[neighbor]) {
          mask[neighbor] = 0;
          queue[count++] = neighbor;
        }
      }
    }
    const w = right - left + 1,
      h = bottom - top + 1;
    if (
      h >= Math.max(12, side * 0.03) &&
      h < side * 0.5 &&
      w >= 0.19 * h &&
      w <= 1.12 * h &&
      count >= 0.1 * w * h
    ) {
      letters.push({
        x: left + w / 2,
        y: top + h / 2,
        w,
        h,
        strength: strength / count,
      });
    }
  }
  return letters.sort((a, b) => a.x - b.x);
}

export function findRow(canvas: HTMLCanvasElement) {
  const side = canvas.width;
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, side, side).data;
  const contrast = localContrast(pixels, side);
  let bestScore = 0;
  let best = null;
  for (const polarity of [-1, 1]) {
    const letters = glyphs(contrast, side, polarity);
    // Chain neighboring shapes of roughly equal height along a shallow slope.
    for (const [index, first] of letters.entries()) {
      const group = [first];
      for (let i = index + 1; i < letters.length; i++) {
        const candidate = letters[i];
        const prev = group[group.length - 1];
        const dx = candidate.x - prev.x;
        if (dx > first.h * 1.45) break;
        if (
          dx < (prev.w + candidate.w) * 0.26 ||
          candidate.h < first.h * 0.79 ||
          candidate.h > first.h * 1.21
        )
          continue;
        if (Math.abs(candidate.y - prev.y) > 0.16 * first.h + dx * 0.25)
          continue;
        group.push(candidate);
      }
      if (group.length < 3 || group.length > 8) continue;
      const last = group[group.length - 1];
      const slope = (last.y - first.y) / (last.x - first.x);
      if (Math.abs(slope) > 0.36) continue;
      const height = group.reduce((sum, g) => sum + g.h, 0) / group.length;
      const score = height * group.reduce((sum, g) => sum + g.strength, 0);
      if (score > bestScore) {
        bestScore = score;
        // A sticker touching the last letter can extend its top. Check
        // the baseline separately to avoid dropping the final character.
        const next = letters.find(
          (g) =>
            g.x > last.x + last.w * 0.7 &&
            g.x < last.x + height * 0.8 &&
            g.h > height &&
            g.h < height * 1.5 &&
            Math.abs(g.y + g.h / 2 - last.y - height / 2) < height * 0.15 &&
            g.w < height * 0.95,
        );
        if (next && group.length < 8)
          group.push({
            ...next,
            y: last.y + slope * (next.x - last.x),
            w: last.w,
            h: height,
          });
        best = { group, slope, height, polarity };
      }
    }
  }
  return best;
}

// Rotate around the center of the row, normalize the letter height, and
// stretch narrow plate fonts towards the proportions of printed text.
export function renderRow(
  crop: HTMLCanvasElement,
  row: NonNullable<ReturnType<typeof findRow>>,
  stretch: number,
  size: number,
) {
  const { group, slope, height, polarity } = row;
  const first = group[0],
    last = group[group.length - 1];
  const span =
    Math.hypot(last.x - first.x, last.y - first.y) + (first.w + last.w) / 2;
  const canvas = document.createElement("canvas");
  const scale = size / height;
  const padding = Math.abs(slope) > 0.15 ? -0.025 : 0.08;
  canvas.width = Math.round((span + height * padding * 2) * scale * stretch);
  canvas.height = Math.round(size * 1.15);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = polarity === 1 ? "black" : "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale * stretch, scale);
  ctx.transform(1, 0, -0.3 * slope, 1, 0, 0);
  ctx.rotate(-Math.atan(slope));
  ctx.translate(
    -(first.x + last.x) / 2 + (first.w - last.w) / 4,
    -(first.y + last.y) / 2,
  );
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(crop, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const gray = (data[i] + 2 * data[i + 1] + data[i + 2]) / 4;
    data[i] = polarity === 1 ? 255 - gray : gray;
    histogram[data[i]]++;
  }
  // Stretch contrast without letting glare or a few black pixels dominate.
  let low = 0,
    high = 255;
  const tail = canvas.width * canvas.height * 0.04;
  for (let count = 0; count + histogram[low] < tail; low++)
    count += histogram[low];
  for (let count = 0; count + histogram[high] < tail; high--)
    count += histogram[high];
  for (let i = 0; i < data.length; i += 4) {
    data[i] =
      data[i + 1] =
      data[i + 2] =
        ((data[i] - low) * 255) / Math.max(high - low, 1);
  }
  ctx.putImageData(image, 0, 0);
  const padded = document.createElement("canvas");
  padded.width = canvas.width + 24;
  padded.height = canvas.height + 24;
  const dest = padded.getContext("2d")!;
  dest.fillStyle = "white";
  dest.fillRect(0, 0, padded.width, padded.height);
  dest.drawImage(canvas, 12, 12);
  return padded;
}

// Some condensed plate fonts draw a W with upright sides. Unlike H, the
// middle stem starts below the top and is separated from both side strokes.
export function checkUprightStrokes(
  text: string,
  row: NonNullable<ReturnType<typeof findRow>>,
  crop: HTMLCanvasElement,
) {
  const { group, polarity, slope } = row;
  if (!text.includes("H") || Math.abs(slope) > 0.1) return text;
  const first = group[0],
    last = group[group.length - 1];
  const pitch = (last.x - first.x) / (text.length - 1);
  const ctx = crop.getContext("2d")!;
  return text
    .split("")
    .map((letter, index) => {
      if (letter !== "H") return letter;
      const glyph = group.find(
        (g) => Math.abs(g.x - first.x - pitch * index) < pitch * 0.2,
      );
      if (!glyph || glyph.w > glyph.h * 0.5) return letter;
      const { x, y, w, h } = glyph;
      const { data } = ctx.getImageData(x - w / 2, y - h / 2, w, h);
      function strokes(fraction: number) {
        const start = Math.floor(fraction * h) * w;
        const line: number[] = [];
        for (let i = 0; i < w; i++)
          line.push(data[(start + i) * 4 + 1] * polarity);
        const min = Math.min(...line),
          max = Math.max(...line);
        if (max - min < 35) return 0;
        const threshold = (max + min) / 2;
        return line.filter(
          (v, i) => v > threshold && (!i || line[i - 1] <= threshold),
        ).length;
      }
      return strokes(0.1) === 2 &&
        strokes(0.3) === 3 &&
        strokes(0.4) === 3 &&
        strokes(0.85) === 2
        ? "W"
        : letter;
    })
    .join("");
}
