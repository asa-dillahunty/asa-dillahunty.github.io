import { useQuery, useQueryClient } from "@tanstack/react-query";
import GoogleSignInButton from "../../../components/GoogleSignInButton";
import { useSiteAuth } from "../../../utils/firebase";
import PageContainer from "../../PageContainer";
import { getAllPlates, getPlatePhotoUrl, type Plate } from "./firebaseFuncs";
import PhotoEditor from "./PhotoEditor";
import styles from "./stylesheets/PlateMate.module.scss";

const platesKey = ["plateMate", "plates"] as const;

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
  const client = useQueryClient();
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
            {user && (
              <PhotoEditor
                key={user.uid}
                onUploaded={() => {
                  void client.invalidateQueries({ queryKey: platesKey });
                }}
              />
            )}
            {user && <PlateList />}
          </>
        )}
      </main>
    </PageContainer>
  );
}
