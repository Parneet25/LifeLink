/**
 * LIFELINK — FIREBASE CLOUD FIRESTORE & AUTHENTICATION INTEGRATION
 * BTech CSE326 Academic Capstone Project
 * 
 * The Firebase Web App config is public client configuration, not a service-account key.
 */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAGQj_VcnlkirPWtMKNO4gscezfK4CFW0s",
  authDomain: "lifelink-658e8.firebaseapp.com",
  projectId: "lifelink-658e8",
  storageBucket: "lifelink-658e8.firebasestorage.app",
  messagingSenderId: "640835342958",
  appId: "1:640835342958:web:6841bfa6101d92af0acc7f"
};

const LIFELINK_ADMIN_EMAIL = "parneet250708@gmail.com";

class FirebaseSyncManager {
  constructor() {
    this.isCloudActive = false;
    this.db = null;
    this.auth = null;
    this.initFirebase();
  }

  initFirebase() {
    if (typeof firebase === "undefined") {
      throw new Error("Firebase SDK failed to load. Check your network connection and Firebase script tags.");
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }

    this.db = firebase.firestore();
    this.auth = firebase.auth();
    this.isCloudActive = true;
    console.log("[LifeLink] Firebase Authentication initialized. App records still use browser-local storage.");
  }

  getStatus() {
    return {
      activeEngine: this.isCloudActive
        ? "Firebase Authentication + browser-local records"
        : "Local Persistent Engine (LocalStorage)",
      isCloudActive: this.isCloudActive,
      projectId: FIREBASE_CONFIG.projectId
    };
  }
}

// Global Firebase Manager instance
window.LifeLinkFirebase = new FirebaseSyncManager();
