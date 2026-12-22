// Import the functions you need from the SDKs you need
import { FirebaseError, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { useEffect, useState } from "react";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAn_Nl2_z_w3p-CVu_VyQS1Qad-sOJe8zE",
  authDomain: "portfolio-asa.firebaseapp.com",
  databaseURL: "https://portfolio-asa-default-rtdb.firebaseio.com",
  projectId: "portfolio-asa",
  storageBucket: "portfolio-asa.appspot.com",
  messagingSenderId: "95224014436",
  appId: "1:95224014436:web:d25d1a2de01ee1368ba171",
  measurementId: "G-96CHPQ87S9",
};

// Initialize Firebase
export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseDb = getFirestore(firebaseApp);
export const firebaseStorage = getStorage(firebaseApp);

/**********************************
 * * * * Auth Functionality * * * *
 **********************************/

export function getSiteAuth() {
  return getAuth(firebaseApp);
}

export function observeUser(listener: (user: User | null) => void) {
  return onAuthStateChanged(getSiteAuth(), listener);
}

export function signInWithGoogle() {
  return signInWithPopup(getSiteAuth(), new GoogleAuthProvider());
}

export function signOutUser() {
  return signOut(getSiteAuth());
}

export function useSiteAuth() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(
    () =>
      observeUser((nextUser) => {
        setUser(nextUser);
        setError("");
      }),
    [],
  );

  async function runAction(
    action: () => Promise<unknown>,
    failureMessage: string,
  ) {
    setPending(true);
    setError("");
    try {
      await action();
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : undefined;
      if (code === "auth/popup-closed-by-user") return;
      setError(
        code === "auth/popup-blocked"
          ? "Allow pop-ups for this site, then try again."
          : failureMessage,
      );
    } finally {
      setPending(false);
    }
  }

  function signIn() {
    return runAction(
      signInWithGoogle,
      "Could not sign in with Google. Try again.",
    );
  }

  function signOut() {
    return runAction(signOutUser, "Could not sign out. Try again.");
  }

  return { user, loading: user === undefined, pending, error, signIn, signOut };
}

/***********************
 * * * * STORAGE * * * *
 ***********************/
