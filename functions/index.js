const { createHash } = require("node:crypto");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const { HttpsError, onCall } = require("firebase-functions/v2/https");

initializeApp();

const db = getFirestore();
const BLOOD_GROUPS = new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);
const URGENCY_LEVELS = new Set(["Emergency", "Urgent", "Routine"]);
const GUEST_BURST_WINDOW_MS = 15 * 60 * 1000;
const GUEST_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const GUEST_BURST_LIMIT = 5;
const GUEST_DAILY_LIMIT = 20;

async function enforceGuestRequestRateLimit(transaction, ipAddress, now) {
  const burstWindowStart = Math.floor(now / GUEST_BURST_WINDOW_MS) * GUEST_BURST_WINDOW_MS;
  const dailyWindowStart = Math.floor(now / GUEST_DAILY_WINDOW_MS) * GUEST_DAILY_WINDOW_MS;
  const ipHash = createHash("sha256").update(ipAddress || "unknown").digest("hex");
  const rateLimitRef = db.collection("guestRequestRateLimits").doc(ipHash);
  const snapshot = await transaction.get(rateLimitRef);
  const current = snapshot.exists ? snapshot.data() : {};
  const burstCount = current.burstWindowStart?.toMillis() === burstWindowStart
    ? current.burstCount
    : 0;
  const dailyCount = current.dailyWindowStart?.toMillis() === dailyWindowStart
    ? current.dailyCount
    : 0;

  if (burstCount >= GUEST_BURST_LIMIT || dailyCount >= GUEST_DAILY_LIMIT) {
    throw new HttpsError("resource-exhausted", "Too many guest requests. Please try again later.");
  }

  transaction.set(rateLimitRef, {
    burstWindowStart: new Date(burstWindowStart),
    burstCount: burstCount + 1,
    dailyWindowStart: new Date(dailyWindowStart),
    dailyCount: dailyCount + 1,
    expireAt: new Date(now + 48 * 60 * 60 * 1000)
  });
}

function requiredText(data, field, maxLength) {
  const value = typeof data[field] === "string" ? data[field].trim() : "";
  if (!value || value.length > maxLength) {
    throw new HttpsError("invalid-argument", `Enter a valid ${field}.`);
  }
  return value;
}

function optionalText(data, field, maxLength) {
  const value = typeof data[field] === "string" ? data[field].trim() : "";
  if (value.length > maxLength) {
    throw new HttpsError("invalid-argument", `${field} must be ${maxLength} characters or fewer.`);
  }
  return value;
}

exports.submitBloodRequest = onCall({
  region: "asia-south1",
  enforceAppCheck: true
}, async request => {
  const data = request.data && typeof request.data === "object" ? request.data : {};
  if (data.consentToProcessRequest !== true) {
    throw new HttpsError("invalid-argument", "Consent to process this blood request is required.");
  }
  if (typeof data.idempotencyKey !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.idempotencyKey)) {
    throw new HttpsError("invalid-argument", "A valid request submission key is required.");
  }
  const bloodGroup = data.bloodGroup;
  const unitsRequired = Number(data.unitsRequired);
  const requiredDate = requiredText(data, "requiredDate", 10);
  const parsedDate = new Date(`${requiredDate}T00:00:00.000Z`);
  const urgency = data.urgency;
  const contactNumber = requiredText(data, "contactNumber", 10);
  const email = optionalText(data, "email", 254).toLowerCase();
  const pinCode = optionalText(data, "pinCode", 6);

  if (!BLOOD_GROUPS.has(bloodGroup)) {
    throw new HttpsError("invalid-argument", "Select a valid blood group.");
  }
  if (!Number.isInteger(unitsRequired) || unitsRequired < 1 || unitsRequired > 10) {
    throw new HttpsError("invalid-argument", "Units required must be between 1 and 10.");
  }
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== requiredDate) {
    throw new HttpsError("invalid-argument", "Enter a valid required date.");
  }
  if (!URGENCY_LEVELS.has(urgency)) {
    throw new HttpsError("invalid-argument", "Select a valid urgency.");
  }
  if (!/^[6-9]\d{9}$/.test(contactNumber)) {
    throw new HttpsError("invalid-argument", "Enter a valid 10-digit Indian mobile number.");
  }
  if (pinCode && !/^[1-9]\d{5}$/.test(pinCode)) {
    throw new HttpsError("invalid-argument", "Enter a valid 6-digit postal PIN code.");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError("invalid-argument", "Enter a valid email address.");
  }

  const now = Date.now();
  const summary = {
    bloodGroup,
    hospitalName: requiredText(data, "hospitalName", 150),
    hospitalCity: requiredText(data, "hospitalCity", 100),
    state: requiredText(data, "state", 80),
    unitsRequired,
    requiredDate,
    urgency,
    status: "Pending"
  };
  const details = {
    ownerUid: request.auth ? request.auth.uid : null,
    requesterName: requiredText(data, "requesterName", 100),
    patientName: requiredText(data, "patientName", 100),
    pinCode,
    contactNumber,
    email,
    notes: optionalText(data, "notes", 1000),
    consentToProcessRequest: true
  };
  const scope = request.auth ? `user:${request.auth.uid}` : "guest";
  const requestId = createHash("sha256")
    .update(`${scope}:${data.idempotencyKey.toLowerCase()}`)
    .digest("hex")
    .slice(0, 32);
  const reference = db.collection("bloodRequests").doc(`LL-REQ-${requestId}`);
  const privateDetails = reference.collection("private").doc("details");
  const transactionResult = await db.runTransaction(async transaction => {
    const existing = await transaction.get(reference);
    if (existing.exists) {
      const existingDetails = await transaction.get(privateDetails);
      if (!existingDetails.exists) {
        throw new HttpsError("failed-precondition", "This request was already processed but is no longer available.");
      }
      const savedDetails = existingDetails.data();
      if (Object.entries(details).some(([field, value]) => savedDetails[field] !== value)) {
        throw new HttpsError("failed-precondition", "This submission key was already used for different request details.");
      }
      const existingSummary = existing.data();
      return {
        id: reference.id,
        ...existingSummary,
        createdAt: existingSummary.createdAt?.toDate().toISOString() || new Date(now).toISOString()
      };
    }

    if (!request.auth) {
      await enforceGuestRequestRateLimit(transaction, request.rawRequest.ip || "unknown", now);
    }

    transaction.create(reference, {
      ...summary,
      createdAt: FieldValue.serverTimestamp()
    });
    transaction.create(privateDetails, {
      ...details,
      consentedAt: FieldValue.serverTimestamp()
    });
    if (request.auth) {
      transaction.create(
        db.collection("users").doc(request.auth.uid).collection("privateRequestIndex").doc(reference.id),
        { createdAt: FieldValue.serverTimestamp() }
      );
    }

    return {
      id: reference.id,
      ...summary,
      createdAt: new Date(now).toISOString()
    };
  });

  return transactionResult;
});

async function deleteQueryInBatches(query) {
  while (true) {
    const snapshot = await query.limit(400).get();
    if (snapshot.empty) return;

    const batch = db.batch();
    snapshot.docs.forEach(document => batch.delete(document.ref));
    await batch.commit();
  }
}

exports.deleteMyAccount = onCall({
  region: "asia-south1",
  enforceAppCheck: true
}, async request => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in before deleting your account.");
  }

  const uid = request.auth.uid;
  const requestIndex = db.collection("users").doc(uid).collection("privateRequestIndex");
  const [indexedRequests, legacyRequests] = await Promise.all([
    requestIndex.get(),
    db.collection("bloodRequests").where("createdByUid", "==", uid).get()
  ]);
  const ownedRequestIds = new Set();
  for (const indexedRequest of indexedRequests.docs) {
    const privateDetails = await db.collection("bloodRequests")
      .doc(indexedRequest.id)
      .collection("private")
      .doc("details")
      .get();
    const ownerUid = privateDetails.exists ? privateDetails.data().ownerUid : null;
    if (typeof ownerUid === "string" && ownerUid && ownerUid !== uid) {
      console.warn("Skipping indexed request with conflicting private owner during account deletion.");
      await indexedRequest.ref.delete();
      continue;
    }
    ownedRequestIds.add(indexedRequest.id);
  }
  for (const legacyRequest of legacyRequests.docs) {
    const privateDetails = await legacyRequest.ref.collection("private").doc("details").get();
    const ownerUid = privateDetails.exists ? privateDetails.data().ownerUid : null;
    if (typeof ownerUid === "string" && ownerUid && ownerUid !== uid) {
      console.warn("Skipping legacy request with conflicting private owner during account deletion.");
      continue;
    }
    ownedRequestIds.add(legacyRequest.id);
  }

  for (const requestId of ownedRequestIds) {
    const bloodRequestRef = db.collection("bloodRequests").doc(requestId);
    const details = await bloodRequestRef.collection("private").get();
    for (let start = 0; start < details.docs.length; start += 400) {
      const batch = db.batch();
      details.docs.slice(start, start + 400).forEach(document => batch.delete(document.ref));
      await batch.commit();
    }
    const batch = db.batch();
    batch.delete(bloodRequestRef);
    batch.delete(requestIndex.doc(requestId));
    await batch.commit();
  }

  await Promise.all([
    deleteQueryInBatches(db.collection("contactRequests").where("donorId", "==", uid)),
    deleteQueryInBatches(db.collection("contactRequests").where("requesterUid", "==", uid))
  ]);
  await Promise.all([
    db.collection("donors").doc(uid).delete(),
    db.collection("users").doc(uid).delete()
  ]);
  await getAuth().deleteUser(uid);
  return { deleted: true };
});
