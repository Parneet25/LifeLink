/**
 * LIFELINK — FIREBASE CLOUD FIRESTORE & AUTHENTICATION INTEGRATION
 * BTech CSE326 Academic Capstone Project
 * 
 * Instructions:
 * 1. Create a Firebase project at https://console.firebase.google.com/
 * 2. Enable "Email/Password" under Authentication -> Sign-in method.
 * 3. Create a Cloud Firestore database in Production or Test mode.
 * 4. Deploy the security rules provided in `firestore.rules`.
 * 5. Replace the placeholder values below with your Firebase Web App credentials.
 */

const FIREBASE_CONFIG = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "lifelink-blood-system.firebaseapp.com",
  projectId: "lifelink-blood-system",
  storageBucket: "lifelink-blood-system.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};

class FirebaseSyncManager {
  constructor() {
    this.isCloudActive = false;
    this.db = null;
    this.auth = null;
    this.initFirebase();
  }

  initFirebase() {
    // Check if real credentials have been provided (not placeholders)
    if (FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith("YOUR_")) {
      try {
        if (typeof firebase !== "undefined") {
          firebase.initializeApp(FIREBASE_CONFIG);
          this.db = firebase.firestore();
          this.auth = firebase.auth();
          this.isCloudActive = true;
          console.log("[LifeLink] Firebase Cloud Firestore initialized successfully.");
        }
      } catch (e) {
        console.warn("[LifeLink] Firebase initialization deferred, running on high-fidelity Local Persistent DB:", e);
      }
    } else {
      console.log("[LifeLink] Storage Engine: Local Persistent DB (Ready for Firebase Cloud integration).");
    }
  }

  getStatus() {
    return {
      activeEngine: this.isCloudActive ? "Firebase Cloud Firestore" : "Local Persistent Engine (LocalStorage)",
      isCloudActive: this.isCloudActive,
      projectId: FIREBASE_CONFIG.projectId
    };
  }
}

// Global Firebase Manager instance
window.LifeLinkFirebase = new FirebaseSyncManager();
