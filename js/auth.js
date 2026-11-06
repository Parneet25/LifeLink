/**
 * LIFELINK — AUTHENTICATION & ROLE-BASED ACCESS CONTROL
 * BTech CSE326 Academic Capstone Project
 * Manages secure user sessions, role checks (Admin, Donor, Guest),
 * and demo-mode quick logins for viva demonstrations.
 */

class LifeLinkAuth {
  constructor() {
    this.sessionKey = LIFELINK_CONFIG.STORAGE_KEYS.SESSION;
    this.currentUser = this.loadSession();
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

  logout() {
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
    return this.currentUser && this.currentUser.role === "admin";
  }

  isDonor() {
    return this.currentUser && this.currentUser.role === "donor";
  }

  /**
   * One-click demo login for examiner viva demonstration
   */
  quickDemoLogin(role = "admin") {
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
