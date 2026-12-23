import { FiPlus } from "react-icons/fi";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FirebaseError } from "firebase/app";
import { uploadPlate } from "./firebaseFuncs";
import type { Area } from "react-easy-crop";
import { usePhotoPreview } from "./usePhotoPreview";
import { usePlateOcr } from "./usePlateOcr";
import PhotoCropper from "./PhotoCropper";
import { initialFrame, sourceCrop } from "./cropGeometry";
import { drawPhotoPreview, type PhotoSource } from "./photoSource";
import styles from "./stylesheets/PhotoEditor.module.scss";

const initialQuality = 50;

interface UploadInput {
  jpeg: Blob;
  plateText: string;
  note: string;
}

function uploadError(error: Error) {
  if (
    error instanceof FirebaseError &&
    ["storage/unauthorized", "permission-denied"].includes(error.code)
  ) {
    return "You need contributor access to upload. Check your account or request access.";
  }
  return "Upload failed. Check your connection and try again.";
}

export default function PhotoEditor({
  onUploaded,
}: {
  onUploaded: () => void;
}) {
  const launcher = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<"edit" | "details">("edit");
  const [plateText, setPlateText] = useState("");
  const [note, setNote] = useState("");
  const [quality, setQuality] = useState(initialQuality);

  const picker = useRef<HTMLInputElement>(null);
  const [frame, setFrame] = useState(initialFrame);
  const [area, setArea] = useState<Area | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<(PhotoSource & { url: string }) | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  const submitting = useRef(false);
  const [uploaded, setUploaded] = useState(false);
  const upload = useMutation({
    gcTime: 0,
    networkMode: "always",
    mutationFn: ({ jpeg, plateText, note }: UploadInput) => {
      if (!navigator.onLine) throw new Error("Offline");
      return uploadPlate(jpeg, plateText, note);
    },
    onSuccess: () => {
      dialog.current?.close();
      setUploaded(true);
      onUploaded();
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  useEffect(() => {
    if (!file) return;
    const canvas = document.createElement("canvas");
    const controller = new AbortController();
    const { signal } = controller;
    let url: string | undefined;

    async function prepare(photo: File) {
      try {
        const original = await drawPhotoPreview(photo, canvas, signal);
        signal.throwIfAborted();
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve),
        );
        signal.throwIfAborted();
        if (!blob) throw new Error("Cannot prepare crop image.");
        url = URL.createObjectURL(blob);
        setSource({ ...original, url });
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        canvas.width = canvas.height = 0;
      }
    }
    void prepare(file);
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  useLayoutEffect(() => {
    if (!file) return;
    dialog.current?.scrollTo(0, 0);
    heading.current?.focus();
  }, [file, step]);

  function resetDraft() {
    setStep("edit");
    setPlateText("");
    setNote("");
  }

  function openEditor(photo: File) {
    resetDraft();
    setUploaded(false);
    setFrame(initialFrame);
    setArea(null);
    setQuality(initialQuality);
    setFailed(false);
    setSource(null);
    setFile(photo);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  const crop = useMemo(
    () => source && area && sourceCrop(area, source, frame.rotation),
    [source, area, frame.rotation],
  );
  const preview = usePhotoPreview(file, crop, frame.rotation, quality);
  const bytes = preview.displayed?.blob.size;
  const jpeg = preview.busy ? null : preview.displayed?.blob;
  const {
    reading,
    suggestion,
    failed: ocrFailed,
  } = usePlateOcr(step === "details" && !plateText ? preview.cropCanvas : null);

  function submit() {
    if (!jpeg || submitting.current || upload.isPending) return;
    submitting.current = true;
    upload.mutate({ jpeg, plateText, note });
  }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={styles.launcher}
        aria-label="Upload photo"
        title="Upload photo"
        aria-haspopup="dialog"
        onClick={() => picker.current?.click()}
      >
        <FiPlus aria-hidden="true" />
      </button>
      {uploaded && (
        <p className={styles.confirmation} role="status">
          Photo uploaded.
        </p>
      )}
      <dialog
        ref={dialog}
        className={styles.editor}
        aria-labelledby="photo-editor-title"
        onCancel={(event) => {
          if (submitting.current) event.preventDefault();
        }}
        onClose={() => {
          resetDraft();
          upload.reset();
          preview.clear();
          setFile(null);
          setSource(null);
          launcher.current?.focus();
        }}
      >
        <input
          hidden
          ref={picker}
          type="file"
          accept="image/*,.heic,.heif"
          onChange={(event) => {
            const photo = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (photo) openEditor(photo);
          }}
        />
        <span className={styles.status} role="status">
          {upload.isPending ? "Uploading photo..." : ""}
        </span>
        <div className={styles.layout} inert={upload.isPending}>
          <div className={styles.heading}>
            <h2 ref={heading} id="photo-editor-title" tabIndex={-1}>
              Fingerprint Vehicle
            </h2>
            <button
              type="button"
              onClick={() => {
                if (!submitting.current) dialog.current?.close();
              }}
            >
              Cancel
            </button>
          </div>

          {step === "details" ? (
            <>
              <div className={`${styles.preview} ${styles.review}`}>
                <img
                  className={styles.jpeg}
                  src={preview.displayed?.url}
                  alt="Cropped license plate"
                />
              </div>
              <div className={styles.fields}>
                <div>
                  <label>
                    Plate text (optional)
                    <input
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={plateText}
                      onChange={(event) =>
                        setPlateText(event.currentTarget.value)
                      }
                    />
                  </label>
                  {!plateText && (
                    <div className={styles.suggestion} role="status">
                      {reading ? (
                        "Reading plate..."
                      ) : suggestion ? (
                        <button
                          type="button"
                          onClick={() => setPlateText(suggestion)}
                        >
                          Use <strong>{suggestion}</strong>
                        </button>
                      ) : ocrFailed ? (
                        "Plate reader unavailable."
                      ) : (
                        "No clear reading. Try zooming in on the plate."
                      )}
                    </div>
                  )}
                </div>
                <label>
                  Note (optional)
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.currentTarget.value)}
                  />
                </label>
              </div>
              <div className={styles.controls}>
                {upload.isError && (
                  <p className={styles.uploadError} role="alert">
                    {uploadError(upload.error)}
                  </p>
                )}
                <div className={styles.actions}>
                  <button
                    type="button"
                    disabled={upload.isPending}
                    onClick={() => setStep("edit")}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={!jpeg || upload.isPending}
                    onClick={submit}
                  >
                    {upload.isPending ? (
                      <span className={styles.spinner} aria-hidden="true" />
                    ) : upload.isError ? (
                      "Retry upload"
                    ) : (
                      "Upload"
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {source ? (
                <PhotoCropper
                  image={source.url}
                  initialArea={area}
                  previewUrl={preview.displayed?.url}
                  busy={preview.busy}
                  frame={frame}
                  setFrame={setFrame}
                  onAreaChange={setArea}
                />
              ) : (
                <div className={styles.preview}>
                  {failed ? (
                    <div className={styles.error}>
                      <p role="alert">
                        Could not open this photo. It may be damaged or
                        unsupported.
                      </p>
                      <button
                        type="button"
                        onClick={() => picker.current?.click()}
                      >
                        Choose another photo
                      </button>
                    </div>
                  ) : (
                    <p role="status">Preparing photo...</p>
                  )}
                </div>
              )}
              <div className={styles.controls}>
                <div>
                  <div className={styles.row}>
                    <label htmlFor="photo-quality">Image quality</label>
                    <strong>{quality}%</strong>
                  </div>
                  <input
                    id="photo-quality"
                    type="range"
                    disabled={!crop}
                    min={1}
                    max={100}
                    step={1}
                    value={quality}
                    aria-valuetext={quality + "%"}
                    onChange={(event) =>
                      setQuality(event.currentTarget.valueAsNumber)
                    }
                  />
                  <div className={styles.row}>
                    <span>Upload size</span>
                    <span
                      aria-busy={preview.busy}
                      title={bytes ? bytes + " bytes" : undefined}
                    >
                      {bytes
                        ? (bytes / 1000).toFixed(1) + " kB"
                        : preview.busy
                          ? "Updating..."
                          : "--"}
                    </span>
                  </div>
                </div>

                {preview.failed && (
                  <div className={styles.row}>
                    <span role="alert">Could not prepare JPEG.</span>
                    <button type="button" onClick={preview.retry}>
                      Retry
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className={styles.primary}
                  disabled={!jpeg}
                  onClick={() => setStep("details")}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
