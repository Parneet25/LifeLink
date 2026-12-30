import { applicationDefault, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const PUBLIC_REQUEST_SUMMARY_FIELDS = new Set([
  "bloodGroup",
  "hospitalName",
  "hospitalCity",
  "state",
  "unitsRequired",
  "requiredDate",
  "urgency",
  "status",
  "createdAt",
  "updatedAt"
]);
const applyChanges = process.argv.slice(2).includes("--apply");
if (process.argv.slice(2).some(argument => argument !== "--apply")) {
  console.error("Usage: node scripts/migrate-request-ownership.mjs [--apply]");
  process.exitCode = 1;
} else {
  const projectId = process.env.GCLOUD_PROJECT || "lifelink-658e8";
  initializeApp(process.env.FIRESTORE_EMULATOR_HOST
    ? { projectId }
    : { credential: applicationDefault(), projectId });
  const db = getFirestore();

  try {
    const requests = await db.collection("bloodRequests").get();
    let candidates = 0;
    let conflicts = 0;
    let migrated = 0;

    for (const request of requests.docs) {
      const ownerUid = request.data().createdByUid;
      if (typeof ownerUid !== "string" || !ownerUid) continue;

      const requestRef = request.ref;
      const detailsRef = requestRef.collection("private").doc("details");
      const indexRef = db.collection("users").doc(ownerUid)
        .collection("privateRequestIndex").doc(request.id);

      const wasMigrated = await db.runTransaction(async transaction => {
        const [currentRequest, currentDetails] = await Promise.all([
          transaction.get(requestRef),
          transaction.get(detailsRef)
        ]);
        if (!currentRequest.exists || currentRequest.data().createdByUid !== ownerUid) {
          return false;
        }

        const existingOwnerUid = currentDetails.exists && currentDetails.data().ownerUid;
        if (typeof existingOwnerUid === "string" && existingOwnerUid && existingOwnerUid !== ownerUid) {
          return "conflict";
        }

        if (!applyChanges) return "candidate";

        if (currentDetails.exists) {
          transaction.set(detailsRef, { ownerUid }, { merge: true });
        }
        transaction.set(indexRef, { migratedAt: FieldValue.serverTimestamp() }, { merge: true });
        const fieldsToRemove = Object.keys(currentRequest.data())
          .filter(field => !PUBLIC_REQUEST_SUMMARY_FIELDS.has(field));
        transaction.update(requestRef, Object.fromEntries(
          fieldsToRemove.map(field => [field, FieldValue.delete()])
        ));
        return "migrated";
      });

      if (wasMigrated === "conflict") conflicts += 1;
      if (wasMigrated === "candidate") candidates += 1;
      if (wasMigrated === "migrated") migrated += 1;
    }

    console.log(applyChanges
      ? `Migrated ${migrated} request(s); skipped ${conflicts} ownership conflict(s).`
      : `Found ${candidates} request(s) to migrate and ${conflicts} ownership conflict(s). No data was changed; resolve conflicts before applying.`);
  } catch (error) {
    console.error(`Request ownership migration failed: ${error.message}`);
    process.exitCode = 1;
  }
}
