import { useRef } from "react";
import { Link } from "react-router-dom";
import ContactModal from "../../../components/ContactModal";
import { PROJECT_HEADER_ID } from "../../Projects";
import PlateGrid from "./PlateGrid";
import { FiMenu } from "react-icons/fi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import GoogleSignInButton from "../../../components/GoogleSignInButton";
import { useSiteAuth } from "../../../utils/firebase";
import PageContainer from "../../PageContainer";
import { getAllPlates } from "./firebaseFuncs";
import PhotoEditor from "./PhotoEditor";
import styles from "./stylesheets/PlateMate.module.scss";

const platesKey = ["plateMate", "plates"] as const;

function PlateList() {
  const { data: plates, isError } = useQuery({
    queryKey: platesKey,
    queryFn: getAllPlates,
  });

  if (isError && !plates) return <p role="alert">Couldn't load plates.</p>;
  if (!plates) return <p role="status">Loading plates...</p>;
  if (!plates.length) return <p>No plates yet.</p>;
  return <PlateGrid plates={plates} />;
}

export default function PlateMate() {
  const contact = useRef<HTMLDialogElement>(null);
  const client = useQueryClient();
  const { user, loading, pending, error, signIn, signOut } = useSiteAuth();

  // Keep the launch screen visible until the initial auth check finishes.
  if (loading) return null;

  return (
    <PageContainer
      header="Plate Mate"
      className={styles.header}
      showNavigation={false}
      showFooter={false}
      headerActions={
        <>
          <button
            type="button"
            className={styles.toggle}
            popoverTarget="plate-actions"
            aria-label="Plate Mate actions"
          >
            <FiMenu />
          </button>
          <nav
            aria-label="Plate Mate"
            id="plate-actions"
            popover="auto"
            className={styles.actions}
          >
            <Link reloadDocument to="/">
              Home
            </Link>
            <Link reloadDocument to={`/#${PROJECT_HEADER_ID}`}>
              Projects
            </Link>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => {
                event.currentTarget.closest("nav")?.hidePopover();
                contact.current?.showModal();
              }}
            >
              Contact Me
            </button>
            {user && (
              <>
                <button type="button" disabled={pending} onClick={signOut}>
                  Sign out
                </button>
                {pending && <p role="status">Signing out...</p>}
                {error && <p role="alert">{error}</p>}
              </>
            )}
          </nav>
          <dialog ref={contact} onClick={() => contact.current?.close()}>
            <ContactModal contactModalRef={contact} />
          </dialog>
        </>
      }
    >
      <main className={styles.main}>
        {user ? (
          <>
            <PlateList />
            <PhotoEditor
              key={user.uid}
              onUploaded={() => {
                void client.invalidateQueries({ queryKey: platesKey });
              }}
            />
          </>
        ) : (
          <>
            <GoogleSignInButton disabled={pending} onClick={signIn} />
            {pending && <p role="status">Signing in...</p>}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </main>
    </PageContainer>
  );
}
