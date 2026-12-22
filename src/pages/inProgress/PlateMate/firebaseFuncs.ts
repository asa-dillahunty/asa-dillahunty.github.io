import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type QueryDocumentSnapshot,
  type Timestamp,
  type WithFieldValue,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import {
  firebaseDb,
  firebaseStorage,
  getSiteAuth,
} from "../../../utils/firebase";

/***********************
 * * * * STORAGE * * * *
 ***********************/

export interface Plate {
  id: string;
  uploadedBy: string;
  uploadedAt: Timestamp;
  plateText?: string;
  plateTextNormalized?: string;
  note?: string;
  elo: number;
}

const STARTING_ELO = 1200;

const plates = collection(firebaseDb, "plates");

function photoRef(plateId: string) {
  if (plateId === "peachy") return ref(firebaseStorage, "peachy.jpeg");
  return ref(firebaseStorage, `plates/${plateId}`);
}

function normalizePlateText(text: string) {
  return text.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function readPlate(snapshot: QueryDocumentSnapshot): Plate {
  const data = snapshot.data({ serverTimestamps: "estimate" });
  return { ...(data as Omit<Plate, "id">), id: snapshot.id };
}

export async function getAllPlates(): Promise<Plate[]> {
  const snapshot = await getDocs(plates);
  return snapshot.docs.map(readPlate);
}

export async function getPlateById(plateId: string): Promise<Plate | null> {
  const snapshot = await getDoc(doc(plates, plateId));
  return snapshot.exists() ? readPlate(snapshot) : null;
}

export async function getPlatesByText(text: string): Promise<Plate[]> {
  const normalized = normalizePlateText(text);
  if (!normalized) return [];

  const snapshot = await getDocs(
    query(plates, where("plateTextNormalized", "==", normalized)),
  );
  return snapshot.docs.map(readPlate);
}

export function getPlatePhotoUrl(plateId: string): Promise<string> {
  return getDownloadURL(photoRef(plateId));
}

export async function uploadPlate(
  photo: File,
  plateText?: string,
  note?: string,
): Promise<string> {
  const user = getSiteAuth().currentUser;
  if (!user) throw new Error("Sign in to upload a plate.");
  if (!photo.size || !photo.type.startsWith("image/")) {
    throw new Error("Choose a non-empty image file.");
  }

  const text = plateText?.trim();

  const plateRef = doc(plates);
  const photoStorageRef = photoRef(plateRef.id);
  const data: WithFieldValue<Omit<Plate, "id">> = {
    uploadedBy: user.uid,
    uploadedAt: serverTimestamp(),
    ...(text && {
      plateText: text,
      plateTextNormalized: normalizePlateText(text),
    }),
    ...(note?.trim() && { note: note.trim() }),
    elo: STARTING_ELO,
  };

  await uploadBytes(photoStorageRef, photo, { contentType: photo.type });
  try {
    await setDoc(plateRef, data);
  } catch (error) {
    console.error("Failed to uploaded metadata. Deleting photo...");
    // Firestore and Storage cannot share a transaction.
    await deleteObject(photoStorageRef).catch((cleanupError) => {
      console.error(
        "Could not remove orphaned photo",
        plateRef.id,
        cleanupError,
      );
    });
    throw error;
  }

  return plateRef.id;
}
