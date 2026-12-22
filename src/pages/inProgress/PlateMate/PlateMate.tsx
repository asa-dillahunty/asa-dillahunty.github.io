import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import GoogleSignInButton from "../../../components/GoogleSignInButton";
import { useSiteAuth } from "../../../utils/firebase";
import PageContainer from "../../PageContainer";
import {
  getAllPlates,
  getPlatePhotoUrl,
  uploadPlate,
  type Plate,
} from "./firebaseFuncs";
import styles from "./stylesheets/PlateMate.module.scss";

const platesKey = ["plateMate", "plates"] as const;

function UploadPhoto() {
  const picker = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const upload = useMutation({
    mutationFn: (file: File) => uploadPlate(file),
    onSuccess: () => client.invalidateQueries({ queryKey: platesKey }),
  });

  return (
    <>
      <input
        hidden
        ref={picker}
        type="file"
        accept="image/*,.heic,.heif"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) upload.mutate(file);
        }}
      />
      <button
        type="button"
        disabled={upload.isPending}
        onClick={() => picker.current?.click()}
      >
        {upload.isPending ? "Uploading..." : "Upload photo"}
      </button>
      {upload.isError && (
        <p role="alert">
          Upload failed. Check that you selected an image and have contributor
          access.
        </p>
      )}
      {upload.isSuccess && <p role="status">Photo uploaded.</p>}
    </>
  );
}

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
      loading="lazy"
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
  ) : null;
}

function PlateList() {
  const { data: plates, isError } = useQuery({
    queryKey: platesKey,
    queryFn: getAllPlates,
  });

  if (isError && !plates) return <p role="alert">Couldn't load plates.</p>;
  return (
    <div className={styles.plates}>
      {plates?.map((plate) => (
        <PlateImage key={plate.id} plate={plate} />
      ))}
    </div>
  );
}

export default function PlateMate() {
  const { user, loading, pending, error, signIn, signOut } = useSiteAuth();

  return (
    <PageContainer header="Plate Mate">
      <main>
        {loading ? (
          <p role="status">Checking your sign-in status...</p>
        ) : (
          <>
            {user ? (
              <button type="button" disabled={pending} onClick={signOut}>
                Sign out
              </button>
            ) : (
              <GoogleSignInButton disabled={pending} onClick={signIn} />
            )}
            {pending && (
              <p role="status">{user ? "Signing out..." : "Signing in..."}</p>
            )}
            {error && <p role="alert">{error}</p>}
            {user && <UploadPhoto key={user.uid} />}
            {user && <PlateList />}
          </>
        )}
      </main>
    </PageContainer>
  );
}
