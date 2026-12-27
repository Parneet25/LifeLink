/**
 * LIFELINK — AUTHENTICATION & ROLE-BASED ACCESS CONTROL
 * BTech CSE326 Academic Capstone Project
 * Manages Firebase Google sessions and local-only legacy demo sessions.
 */

class LifeLinkAuth {
  constructor() {
    this.sessionKey = LIFELINK_CONFIG.STORAGE_KEYS.SESSION;
    this.cloudAuth = window.LifeLinkFirebase && window.LifeLinkFirebase.isCloudActive
      ? window.LifeLinkFirebase.auth
      : null;
    this.currentUser = this.cloudAuth ? null : this.loadSession();

    if (this.cloudAuth) {
      localStorage.removeItem(this.sessionKey);
      window.LifeLinkFirebase.auth.onAuthStateChanged(
        (firebaseUser) => {
          this.currentUser = firebaseUser ? this.toLifeLinkUser(firebaseUser) : null;
          this.onAuthChange();
        },
        (error) => {
          console.error("Firebase auth state error:", error);
          if (window.LifeLinkApp) {
            window.LifeLinkApp.showToast("Sign-In Error", error.message, "error");
          }
        }
      );
    }
  }

  toLifeLinkUser(firebaseUser) {
    const isAdmin = firebaseUser.email === LIFELINK_ADMIN_EMAIL && firebaseUser.emailVerified;
    return {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email,
      email: firebaseUser.email,
      role: isAdmin ? "admin" : "donor",
      donorId: null,
      authProvider: firebaseUser.providerData[0]?.providerId || "password",
      emailVerified: firebaseUser.emailVerified
    };
  }

  loadSession() {
    try {
      const data = localStorage.getItem(this.sessionKey);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error("Session load error:", e);
      return null;
    }
  }

  saveSession(user) {
    this.currentUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      donorId: user.donorId || null,
      loginTime: new Date().toISOString()
    };
    localStorage.setItem(this.sessionKey, JSON.stringify(this.currentUser));
    this.onAuthChange();
  }

  login(email, password) {
    if (this.cloudAuth) {
      throw new Error("Use Continue with Google to sign in.");
    }
    if (!email || !password) {
      throw new Error("Please enter both email address and password.");
    }

    const user = window.LifeLinkDB.findUserByCredentials(email, password);
    if (!user) {
      throw new Error("Invalid email or password. Please verify your credentials.");
    }

    this.saveSession(user);
    return this.currentUser;
  }

  async signInWithGoogle() {
    if (!this.cloudAuth) {
      throw new Error("Google sign-in is unavailable because Firebase is not configured.");
    }

    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await this.cloudAuth.signInWithPopup(provider);
    this.currentUser = this.toLifeLinkUser(result.user);
    this.onAuthChange();
    return this.currentUser;
  }

  async signInWithEmailPassword(email, password) {
    if (!this.cloudAuth) {
      throw new Error("Email and password sign-in is unavailable because Firebase is not configured.");
    }
    if (!email || !password) {
      throw new Error("Please enter both email address and password.");
    }

    const result = await this.cloudAuth.signInWithEmailAndPassword(email.trim(), password);
    this.currentUser = this.toLifeLinkUser(result.user);
    this.onAuthChange();
    return this.currentUser;
  }

  async logout() {
    if (this.cloudAuth) {
      await this.cloudAuth.signOut();
      return;
    }

    this.currentUser = null;
    localStorage.removeItem(this.sessionKey);
    this.onAuthChange();
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return !!this.currentUser;
  }

  isAdmin() {
    if (this.cloudAuth) {
      const user = this.cloudAuth.currentUser;
      return !!user && user.email === LIFELINK_ADMIN_EMAIL && user.emailVerified;
    }
    return this.currentUser && this.currentUser.role === "admin";
  }

  isDonor() {
    return !!this.currentUser && this.currentUser.role === "donor";
  }

  /**
   * One-click demo login for examiner viva demonstration
   */
  quickDemoLogin(role = "admin") {
    if (this.cloudAuth) {
      throw new Error("Demo accounts are disabled when Firebase sign-in is active.");
    }
    if (role === "admin") {
      return this.login("admin@lifelink.org", "Admin@1234");
    } else if (role === "donor") {
      return this.login("priya.sharma@example.com", "Donor@1234");
    }
  }

  onAuthChange() {
    // Notify application controller to re-render navbar and dashboard states
    if (window.LifeLinkApp && typeof window.LifeLinkApp.handleAuthChange === "function") {
      window.LifeLinkApp.handleAuthChange(this.currentUser);
    }
  }
}

// Global Auth Singleton instance
window.LifeLinkAuth = new LifeLinkAuth();
