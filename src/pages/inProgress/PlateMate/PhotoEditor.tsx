import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FirebaseError } from "firebase/app";
import { uploadPlate } from "./firebaseFuncs";
import type { Area } from "react-easy-crop";
import { usePhotoPreview } from "./usePhotoPreview";
import PhotoCropper from "./PhotoCropper";
import { initialFrame, sourceCrop } from "./cropGeometry";
import { drawPhotoPreview, type PhotoSource } from "./photoSource";
import styles from "./stylesheets/PhotoEditor.module.scss";

const initialQuality = 50;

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
    mutationFn: (jpeg: Blob) => {
      if (!navigator.onLine) throw new Error("Offline");
      return uploadPlate(jpeg);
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

  function openEditor(photo: File) {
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

  function submit() {
    if (!jpeg || submitting.current || upload.isPending) return;
    submitting.current = true;
    upload.mutate(jpeg);
  }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={styles.launcher}
        aria-haspopup="dialog"
        onClick={() => picker.current?.click()}
      >
        Upload photo
      </button>
      {uploaded && <p role="status">Photo uploaded.</p>}
      <dialog
        ref={dialog}
        className={styles.editor}
        aria-labelledby="photo-editor-title"
        onCancel={(event) => {
          if (submitting.current) event.preventDefault();
        }}
        onClose={() => {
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
            <h2 id="photo-editor-title">Edit photo</h2>
            <button
              type="button"
              onClick={() => {
                if (!submitting.current) dialog.current?.close();
              }}
            >
              Cancel
            </button>
          </div>

          {source ? (
            <PhotoCropper
              image={source.url}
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
                    Could not open this photo. It may be damaged or unsupported.
                  </p>
                  <button type="button" onClick={() => picker.current?.click()}>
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
            {upload.isError && (
              <p className={styles.uploadError} role="alert">
                {uploadError(upload.error)}
              </p>
            )}
            <button
              type="button"
              className={styles.upload}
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
      </dialog>
    </>
  );
}
