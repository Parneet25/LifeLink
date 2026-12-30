import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [uid, action] = process.argv.slice(2);
const expectedEmail = (process.env.LIFELINK_ADMIN_EMAIL || "parneet250708@gmail.com").toLowerCase();
const projectId = process.env.GCLOUD_PROJECT || "lifelink-658e8";

if (!uid || (action && action !== "--revoke")) {
  console.error("Usage: npm run set-admin-claim -- <firebase-auth-uid> [--revoke]");
  process.exitCode = 1;
} else {
  initializeApp({ credential: applicationDefault(), projectId });

  try {
    const auth = getAuth();
    const user = await auth.getUser(uid);
    if (!user.email || user.email.toLowerCase() !== expectedEmail) {
      throw new Error(`The target account must use the configured administrator email (${expectedEmail}).`);
    }
    if (!user.emailVerified) {
      throw new Error("Verify the administrator email in Firebase Authentication before setting its claim.");
    }

    const claims = { ...(user.customClaims || {}) };
    if (action === "--revoke") {
      delete claims.admin;
    } else {
      claims.admin = true;
    }
    await auth.setCustomUserClaims(uid, claims);
    console.log(action === "--revoke"
      ? `Removed the admin claim from ${user.email}.`
      : `Granted the admin claim to ${user.email}. Sign out and back in to refresh the ID token.`);
  } catch (error) {
    console.error(`Could not update the administrator claim: ${error.message}`);
    process.exitCode = 1;
  }
}
