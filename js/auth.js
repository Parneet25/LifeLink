/**
 * Firebase Authentication and claim-backed application identity.
 * User profile documents are private Firestore records; credentials stay in Firebase Auth.
 */

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getIdTokenResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db, functions, getFirebaseErrorMessage } from "./firebase-config.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";

class LifeLinkAuth {
  constructor() {
    this.currentUser = null;
    this.userSync = null;
    this.ready = new Promise(resolve => {
      this.resolveReady = resolve;
    });

    onAuthStateChanged(auth, firebaseUser => {
      this.syncFirebaseUser(firebaseUser).catch(error => {
        console.error("Firebase auth state handling failed:", error);
        this.currentUser = firebaseUser ? this.toBasicUser(firebaseUser) : null;
        this.notifyAuthChange();
        this.resolveReady();
        this.showAuthError(error);
      });
    }, error => {
      console.error("Firebase auth state error:", error);
      this.currentUser = null;
      this.notifyAuthChange();
      this.resolveReady();
      this.showAuthError(error);
    });
  }

  async syncFirebaseUser(firebaseUser) {
    if (!firebaseUser) {
      await this.handleFirebaseUser(null);
      return this.currentUser;
    }

    if (this.userSync && this.userSync.uid === firebaseUser.uid) {
      await this.userSync.promise;
      return this.currentUser;
    }

    const userSync = {
      uid: firebaseUser.uid,
      promise: this.handleFirebaseUser(firebaseUser)
    };
    this.userSync = userSync;
    try {
      await userSync.promise;
      return this.currentUser;
    } finally {
      if (this.userSync === userSync) this.userSync = null;
    }
  }

  toBasicUser(firebaseUser) {
    return {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email || "LifeLink user",
      email: firebaseUser.email || "",
      donorId: null,
      isAdmin: false,
      emailVerified: firebaseUser.emailVerified
    };
  }

  async handleFirebaseUser(firebaseUser) {
    if (!firebaseUser) {
      this.currentUser = null;
      this.notifyAuthChange();
      this.resolveReady();
      return;
    }

    const userRef = doc(db, "users", firebaseUser.uid);
    const userSnapshot = await getDoc(userRef);
    const profile = userSnapshot.exists() ? userSnapshot.data() : null;

    const userData = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || "",
      displayName: (firebaseUser.displayName || "LifeLink user").slice(0, 100)
    };
    if (firebaseUser.emailVerified) {
      userData.updatedAt = serverTimestamp();
      if (!userSnapshot.exists()) userData.createdAt = serverTimestamp();
      await setDoc(userRef, userData, { merge: true });
    }

    const token = await getIdTokenResult(firebaseUser);
    const claims = token.claims || {};
    this.currentUser = {
      id: firebaseUser.uid,
      name: userData.displayName,
      email: userData.email,
      donorId: firebaseUser.emailVerified && profile && profile.donorProfile ? firebaseUser.uid : null,
      isAdmin: claims.admin === true && firebaseUser.emailVerified,
      emailVerified: firebaseUser.emailVerified,
      authProvider: firebaseUser.providerData[0]?.providerId || "password"
    };

    this.notifyAuthChange();
    this.resolveReady();
  }

  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    return this.syncFirebaseUser(result.user);
  }

  async signInWithEmailPassword(email, password) {
    if (!email || !password) {
      throw new Error("Please enter both email address and password.");
    }

    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return this.syncFirebaseUser(result.user);
  }

  async createEmailPasswordAccount(email, password) {
    if (!email || !password) {
      throw new Error("Please enter both email address and password.");
    }
    if (password.length < 6) {
      throw new Error("Choose a password with at least 6 characters.");
    }

    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await sendEmailVerification(result.user);
    return this.syncFirebaseUser(result.user);
  }

  async reloadCurrentUser() {
    if (!auth.currentUser) throw new Error("Sign in before refreshing your account.");
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    return this.syncFirebaseUser(auth.currentUser);
  }

  async logout() {
    await signOut(auth);
  }

  async deleteAccount() {
    if (!auth.currentUser) throw new Error("Sign in again before deleting your account.");
    const deleteAccount = httpsCallable(functions, "deleteMyAccount");
    await deleteAccount();
    await signOut(auth);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return !!this.currentUser;
  }

  isAdmin() {
    return !!this.currentUser && this.currentUser.isAdmin === true;
  }

  isDonor() {
    return !!this.currentUser && !!this.currentUser.donorId;
  }

  async refreshUserProfile() {
    const user = auth.currentUser;
    if (!user) return;
    const snapshot = await getDoc(doc(db, "users", user.uid));
    const profile = snapshot.exists() ? snapshot.data() : null;
    if (this.currentUser) {
      this.currentUser.donorId = profile && profile.donorProfile ? user.uid : null;
      this.notifyAuthChange();
    }
  }

  notifyAuthChange() {
    if (window.LifeLinkApp && typeof window.LifeLinkApp.handleAuthChange === "function") {
      window.LifeLinkApp.handleAuthChange(this.currentUser);
    }
  }

  showAuthError(error) {
    const message = getFirebaseErrorMessage(error, "Your sign-in state could not be loaded.");
    if (window.LifeLinkApp) {
      window.LifeLinkApp.showToast("Sign-In Error", message, "error");
    } else {
      window.LifeLinkStartupError = message;
    }
  }
}

window.LifeLinkAuth = new LifeLinkAuth();

export { LifeLinkAuth };
