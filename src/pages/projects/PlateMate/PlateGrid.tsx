import { useLayoutEffect, useRef, useState } from "react";
import type { Plate } from "./firebaseFuncs";
import styles from "./stylesheets/PlateMate.module.scss";
import { useQuery } from "@tanstack/react-query";
import { getPlatePhotoUrl } from "./firebaseFuncs";
function PlateImage({ plate }: { plate: Plate }) {
  const { data: url } = useQuery({
    queryKey: ["plateMate", "plate photo", plate.id],
    queryFn: () => getPlatePhotoUrl(plate.id),
  });

  return url ? (
    <img
      key={url}
      src={url}
      alt={plate.plateText || "License plate"}
      draggable={false}
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
  ) : null;
}

// A coprime row offset visits every plate even when scrolling vertically.
function rowStride(n: number) {
  function gcd(a: number, b: number): number {
    return b ? gcd(b, a % b) : a;
  }
  let stride = Math.round(Math.sqrt(n));
  while (gcd(stride, n) !== 1) stride++;
  return stride;
}

const center = 1000000;
const overscan = 2;

export default function PlateGrid({ plates }: { plates: Plate[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [view, setView] = useState({
    row: 0,
    col: 0,
    rows: 0,
    cols: 0,
    size: 1,
    x: 0,
    y: 0,
  });

  useLayoutEffect(() => {
    const el = viewport.current!;
    let size = 0;
    let width = 0;
    let height = 0;
    // Physical scroll positions of logical column and row zero.
    let x = center;
    let y = center;
    function update() {
      if (!size) return;
      // Move the origin by exactly the same distance as the scroll position.
      if (Math.abs(el.scrollLeft - center) > center / 2) {
        const before = el.scrollLeft;
        el.scrollLeft = center;
        x += el.scrollLeft - before;
      }
      if (Math.abs(el.scrollTop - center) > center / 2) {
        const before = el.scrollTop;
        el.scrollTop = center;
        y += el.scrollTop - before;
      }
      const col = Math.floor((el.scrollLeft - x) / size) - overscan;
      const row = Math.floor((el.scrollTop - y) / size) - overscan;
      const cols = Math.ceil(width / size) + 1 + 2 * overscan;
      const rows = Math.ceil(height / size) + 1 + 2 * overscan;
      const next = { row, col, rows, cols, size, x, y };
      setView((prev) =>
        prev.row === row &&
        prev.col === col &&
        prev.size === size &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.rows === rows &&
        prev.cols === cols
          ? prev
          : next,
      );
    }
    function resize() {
      const cx = size ? (el.scrollLeft + width / 2 - x) / size : null;
      const cy = size ? (el.scrollTop + height / 2 - y) / size : null;
      width = el.clientWidth;
      height = el.clientHeight;
      const columns =
        width < 600
          ? 2
          : width < 1000
            ? 3
            : Math.max(4, Math.round(width / 300));
      size = Math.ceil(width / columns);
      el.scrollTo(center, center);
      x =
        cx === null
          ? center
          : Math.round(el.scrollLeft + width / 2 - cx * size);
      y =
        cy === null
          ? center
          : Math.round(el.scrollTop + height / 2 - cy * size);
      update();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    el.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  const stride = rowStride(plates.length);
  const cells = [];
  for (let row = view.row; row < view.row + view.rows; row++) {
    for (let col = view.col; col < view.col + view.cols; col++) {
      const index = (col + row * stride) % plates.length;
      const plate = plates[index < 0 ? index + plates.length : index];
      cells.push(
        <div
          key={row + "," + col}
          className={styles.cell}
          style={{
            left: view.x + col * view.size,
            top: view.y + row * view.size,
            width: view.size,
            height: view.size,
          }}
        >
          <PlateImage key={plate.id} plate={plate} />
        </div>,
      );
    }
  }
  return (
    <div
      ref={viewport}
      className={styles.grid}
      tabIndex={0}
      role="region"
      aria-label="Plate photos. Scroll or use arrow keys to explore."
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event) => {
        if (
          !drag.current ||
          !event.currentTarget.hasPointerCapture(event.pointerId)
        )
          return;
        event.currentTarget.scrollBy(
          drag.current.x - event.clientX,
          drag.current.y - event.clientY,
        );
        drag.current = { x: event.clientX, y: event.clientY };
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <div style={{ width: center * 2, height: center * 2 }} />
      {cells}
    </div>
  );
}
