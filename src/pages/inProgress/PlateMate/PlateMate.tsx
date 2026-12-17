import GoogleSignInButton from "../../../components/GoogleSignInButton";
import { useSiteAuth } from "../../../utils/firebase";
import PageContainer from "../../PageContainer";
import styles from "./stylesheets/PlateMate.module.scss";

export default function PlateMate() {
  const { user, loading, pending, error, signIn, signOut } = useSiteAuth();

  return (
    <PageContainer header="Plate Mate">
      <main>
        {loading ? (
          <p role="status">Checking your sign-in status…</p>
        ) : (
          <>
            {user && (
              <p>
                Signed in as {user.displayName || user.email || "a Google user"}
              </p>
            )}
            {user ? (
              <button type="button" disabled={pending} onClick={signOut}>
                Sign out
              </button>
            ) : (
              <GoogleSignInButton disabled={pending} onClick={signIn} />
            )}
            {pending && (
              <p role="status">{user ? "Signing out…" : "Signing in…"}</p>
            )}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </main>
    </PageContainer>
  );
}
