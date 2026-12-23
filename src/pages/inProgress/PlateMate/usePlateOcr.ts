import { useEffect, useState } from "react";
import { readPlate } from "./plateOcr";

export function usePlateOcr(canvas: HTMLCanvasElement | null) {
  const [result, setResult] = useState<{
    canvas: HTMLCanvasElement;
    suggestion: string | null;
    failed?: boolean;
  } | null>(null);

  const current = result?.canvas === canvas ? result : null;

  useEffect(() => {
    if (!canvas || current) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = window.setTimeout(() => {
      controller.abort();
      setResult({ canvas, suggestion: null, failed: true });
    }, 20000);

    void readPlate(canvas, signal)
      .catch(() => undefined)
      .then((suggestion) => {
        window.clearTimeout(timeout);
        if (!signal.aborted)
          setResult({
            canvas,
            suggestion: suggestion ?? null,
            failed: suggestion === undefined,
          });
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [canvas, current]);

  return {
    failed: current?.failed,
    reading: !!canvas && !current,
    suggestion: current?.suggestion,
  };
}
