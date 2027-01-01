import type { Dispatch, SetStateAction } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { FiRefreshCcw, FiRotateCw, FiZoomIn, FiZoomOut } from "react-icons/fi";
import { initialFrame, rotate, type Frame } from "./cropGeometry";
import styles from "./stylesheets/PhotoEditor.module.scss";

const maxZoom = 8;
const step = 8;

interface Props {
  image: string;
  initialArea: Area | null;
  previewUrl?: string;
  busy: boolean;
  frame: Frame;
  setFrame: Dispatch<SetStateAction<Frame>>;
  onAreaChange: (area: Area) => void;
}

export default function PhotoCropper({
  image,
  initialArea,
  previewUrl,
  busy,
  frame,
  setFrame,
  onAreaChange,
}: Props) {
  function zoomBy(factor: number) {
    setFrame((current) => {
      const zoom = Math.min(maxZoom, Math.max(1, current.zoom * factor));
      const ratio = zoom / current.zoom;
      return {
        ...current,
        zoom,
        crop: { x: current.crop.x * ratio, y: current.crop.y * ratio },
      };
    });
  }

  return (
    <>
      <div className={styles.preview} aria-busy={busy}>
        <Cropper
          image={image}
          initialCroppedAreaPercentages={initialArea ?? undefined}
          {...frame}
          aspect={1}
          objectFit="cover"
          maxZoom={maxZoom}
          keyboardStep={step}
          showGrid={false}
          classes={{ cropAreaClassName: styles.cropArea }}
          cropperProps={{
            "aria-label": "Square crop",
            "aria-describedby": "crop-help",
          }}
          mediaProps={{ alt: "Selected photo" }}
          onCropChange={(crop) => setFrame((current) => ({ ...current, crop }))}
          onZoomChange={(zoom) => setFrame((current) => ({ ...current, zoom }))}
          onCropAreaChange={onAreaChange}
        />
        {previewUrl && (
          <img
            className={styles.jpeg}
            src={previewUrl}
            alt=""
            draggable={false}
          />
        )}
      </div>
      <div className={styles.framing}>
        <p id="crop-help">Drag to move. Pinch to zoom.</p>
        <div className={styles.tools} role="group" aria-label="Framing">
          <button
            type="button"
            disabled={frame.zoom <= 1}
            onClick={() => zoomBy(1 / 1.2)}
          >
            <FiZoomOut aria-hidden="true" />
            Zoom out
          </button>
          <button
            type="button"
            disabled={frame.zoom >= maxZoom}
            onClick={() => zoomBy(1.2)}
          >
            <FiZoomIn aria-hidden="true" />
            Zoom in
          </button>
          <button type="button" onClick={() => setFrame(rotate)}>
            <FiRotateCw aria-hidden="true" />
            Rotate
          </button>
          <button type="button" onClick={() => setFrame(initialFrame)}>
            <FiRefreshCcw aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </>
  );
}
