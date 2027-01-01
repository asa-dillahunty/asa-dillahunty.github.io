import type { Area, Size } from "react-easy-crop";

export const initialFrame = { crop: { x: 0, y: 0 }, zoom: 1, rotation: 0 };
export type Frame = typeof initialFrame;

function rotatedSize(size: Size, rotation: number) {
  return rotation % 180 === 0
    ? size
    : { width: size.height, height: size.width };
}

export function rotate(frame: Frame): Frame {
  return {
    ...frame,
    rotation: (frame.rotation + 90) % 360,
    crop: { x: -frame.crop.y, y: frame.crop.x },
  };
}

// Percentages refer to the rotated image, including after a phone resize.
export function sourceCrop(area: Area, source: Size, rotation: number): Area {
  const { width, height } = rotatedSize(source, rotation);
  const side = Math.max(
    1,
    Math.min(
      width,
      height,
      Math.round(Math.min(area.width * width, area.height * height) / 100),
    ),
  );
  function start(center: number, length: number) {
    return Math.max(
      0,
      Math.min(length - side, Math.round((center * length) / 100 - side / 2)),
    );
  }
  return {
    x: start(area.x + area.width / 2, width),
    y: start(area.y + area.height / 2, height),
    width: side,
    height: side,
  };
}
