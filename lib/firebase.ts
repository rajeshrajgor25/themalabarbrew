import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

/** Server-only Firestore (Admin SDK). Never import from client components. */
function app() {
  if (getApps().length) return getApps()[0];
  const projectId = process.env.FIREBASE_PROJECT_ID || "themalabarbrew-0";
  // On Firebase App Hosting / Google Cloud, credentials are automatic.
  // Elsewhere (local, Vercel) use FIREBASE_SERVICE_ACCOUNT (JSON) or GOOGLE_APPLICATION_CREDENTIALS (file path).
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  return initializeApp({ credential: sa ? cert(JSON.parse(sa)) : applicationDefault(), projectId });
}
export const fs = () => getFirestore(app());
