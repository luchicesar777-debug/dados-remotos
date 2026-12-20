
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, set, get, update, onValue, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const configured =
  !!firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== "REEMPLAZAR_API_KEY" &&
  !!firebaseConfig.projectId &&
  firebaseConfig.projectId !== "REEMPLAZAR_PROJECT_ID" &&
  (
    firebaseConfig.databaseURL?.includes("firebasedatabase.app") ||
    firebaseConfig.databaseURL?.includes("firebaseio.com")
  );

const app = configured ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getDatabase(app) : null;

export { configured, auth, db, ref, set, get, update, onValue, runTransaction, signInAnonymously };

export async function connectAuth() {
  if (!configured) throw new Error("Falta completar js/firebase-config.js.");
  if (!auth.currentUser) await signInAnonymously(auth);
  return auth.currentUser;
}
