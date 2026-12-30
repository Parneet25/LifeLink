/**
 * Firebase modular SDK setup for the existing LifeLink Firebase project.
 * Web app configuration is public; database access is protected by Firestore rules.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  connectAuthEmulator,
  getAuth
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import {
  connectFirestoreEmulator,
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  connectFunctionsEmulator,
  getFunctions
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { LIFELINK_CONFIG } from "./config.js";

const LOCAL_EMULATOR_PROJECT_ID = "demo-lifelink-rules-test";
const isLocalEmulatorMode =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyAGQj_VcnlkirPWtMKNO4gscezfK4CFW0s",
  authDomain: "lifelink-658e8.firebaseapp.com",
  projectId: isLocalEmulatorMode ? LOCAL_EMULATOR_PROJECT_ID : "lifelink-658e8",
  storageBucket: "lifelink-658e8.firebasestorage.app",
  messagingSenderId: "640835342958",
  appId: "1:640835342958:web:6841bfa6101d92af0acc7f"
});

const app = initializeApp(FIREBASE_CONFIG);
if (isLocalEmulatorMode) {
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, "asia-south1");

if (isLocalEmulatorMode) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}

const appCheckSiteKey = LIFELINK_CONFIG.APP_CHECK_SITE_KEY.trim();
// Demo projects have no live App Check backend; emulator mode must not request cloud attestation.
const appCheck = !isLocalEmulatorMode && appCheckSiteKey
  ? initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true
  })
  : null;

if (!isLocalEmulatorMode && !appCheck) {
  console.error("Firebase App Check is not configured. Protected callable functions will reject requests until APP_CHECK_SITE_KEY is set.");
}

window.LifeLinkFirebase = { app, auth, db, functions, appCheck, isCloudActive: true };

const FIREBASE_ERROR_MESSAGES = {
  "auth/email-already-in-use": "An account already exists for this email. Sign in instead.",
  "auth/expired-action-code": "This verification link has expired. Request a new email verification link.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/popup-blocked": "Your browser blocked the Google sign-in window. Allow pop-ups and try again.",
  "auth/popup-closed-by-user": "Google sign-in was closed before it finished.",
  "auth/requires-recent-login": "Sign in again before performing this sensitive account action.",
  "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again.",
  "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes before trying again.",
  "auth/user-disabled": "This account has been disabled. Contact the LifeLink administrator.",
  "auth/user-not-found": "No account exists for this email.",
  "auth/weak-password": "Choose a password with at least 6 characters.",
  "auth/wrong-password": "The email or password is incorrect.",
  "permission-denied": "You do not have permission to perform that action.",
  "unauthenticated": "Your session expired. Sign in again and retry.",
  "unavailable": "LifeLink could not reach Cloud Firestore. Check your connection and retry.",
  "deadline-exceeded": "The database request timed out. Please try again.",
  "functions/failed-precondition": "The account service is not ready yet. Check the Firebase setup and retry.",
  "functions/invalid-argument": "Check the request information and try again.",
  "functions/internal": "The account service could not complete this operation. Please try again.",
  "functions/unauthenticated": "Firebase could not verify this app. Check the App Check setup and try again.",
  "functions/unavailable": "The account service is temporarily unavailable. Please try again."
};

export function getFirebaseErrorMessage(error, fallback = "The request could not be completed. Please try again.") {
  const code = error && typeof error.code === "string" ? error.code : "";
  if (code && FIREBASE_ERROR_MESSAGES[code]) return FIREBASE_ERROR_MESSAGES[code];
  if (code === "already-exists") return "This record already exists.";
  if (code === "not-found") return "The requested record was not found.";
  if (code === "failed-precondition") return "The service is not ready yet. Check the Firebase setup and retry.";
  return fallback;
}

export { FIREBASE_CONFIG, app, auth, db, functions };
