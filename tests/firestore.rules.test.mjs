import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signOut
} from "firebase/auth";
import { CustomProvider, initializeAppCheck } from "firebase/app-check";
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable
} from "firebase/functions";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";

const projectId = "demo-lifelink-rules-test";
let testEnv;
let functionsApp;
let submitBloodRequest;
let deleteMyAccount;
let unattestedApp;
let unattestedSubmitBloodRequest;

const donorSummary = {
  displayName: "A. Donor",
  bloodGroup: "O+",
  state: "Punjab",
  city: "Ludhiana",
  pinCode: "141001",
  status: "Available",
  consentPublicSearch: true,
  createdAt: new Date(),
  updatedAt: new Date()
};

const requestSummary = {
  bloodGroup: "B+",
  hospitalName: "City Hospital",
  hospitalCity: "Ludhiana",
  state: "Punjab",
  unitsRequired: 2,
  requiredDate: "2026-10-10",
  urgency: "Urgent",
  status: "Pending",
  createdByUid: "request-owner",
  patientName: "Legacy Patient",
  requesterContact: "9876543210",
  createdAt: new Date()
};

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: await readFile(new URL("../firestore.rules", import.meta.url), "utf8")
    }
  });
  functionsApp = initializeApp({ apiKey: "test-api-key", projectId }, "rules-functions-test");
  initializeAppCheck(functionsApp, {
    provider: new CustomProvider({
      getToken: async () => ({
        token: "rules-test-app-check-token",
        expireTimeMillis: Date.now() + 60 * 60 * 1000
      })
    })
  });
  const auth = getAuth(functionsApp);
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  const functions = getFunctions(functionsApp, "asia-south1");
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  submitBloodRequest = httpsCallable(functions, "submitBloodRequest");
  deleteMyAccount = httpsCallable(functions, "deleteMyAccount");
  unattestedApp = initializeApp({ apiKey: "test-api-key", projectId }, "rules-functions-unattested-test");
  const unattestedFunctions = getFunctions(unattestedApp, "asia-south1");
  connectFunctionsEmulator(unattestedFunctions, "127.0.0.1", 5001);
  unattestedSubmitBloodRequest = httpsCallable(unattestedFunctions, "submitBloodRequest");
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await Promise.all([
      db.doc("donors/searchable-donor").set(donorSummary),
      db.doc("donors/private-donor").set({ ...donorSummary, consentPublicSearch: false, pinCode: "" }),
      db.doc("users/request-owner").set({ uid: "request-owner", email: "owner@example.com" }),
      db.doc("users/other-user").set({ uid: "other-user", email: "other@example.com" }),
      db.doc("bloodRequests/request-1").set(requestSummary),
      db.doc("bloodRequests/request-1/private/details").set({
        requesterName: "Private Requester",
        patientName: "Private Patient",
        pinCode: "141001",
        contactNumber: "9876543210",
        email: "private@example.com",
        notes: "Private medical request details"
      }),
      db.doc("bloodRequests/request-2").set({
        bloodGroup: "O+",
        hospitalName: "Regional Hospital",
        hospitalCity: "Amritsar",
        state: "Punjab",
        unitsRequired: 1,
        requiredDate: "2026-10-10",
        urgency: "Routine",
        status: "Pending",
        createdAt: new Date()
      }),
      db.doc("bloodRequests/request-2/private/details").set({
        ownerUid: "request-owner",
        requesterName: "Private Owner",
        patientName: "Private Patient",
        contactNumber: "9876543210"
      }),
      db.doc("bloodRequests/conflicting-owner").set({
        ...requestSummary,
        createdByUid: "request-owner"
      }),
      db.doc("bloodRequests/conflicting-owner/private/details").set({
        ownerUid: "other-user",
        patientName: "Conflict Patient"
      })
    ]);
  });
});

after(async () => {
  await testEnv?.cleanup();
  if (functionsApp) await deleteApp(functionsApp);
  if (unattestedApp) await deleteApp(unattestedApp);
});

test("public donor search exposes the consented summary, not private account data", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(guestDb, "donors/searchable-donor")));
  await assertFails(getDoc(doc(guestDb, "donors/private-donor")));
  await assertFails(getDoc(doc(guestDb, "users/searchable-donor")));
});

test("public donor search query includes the status required by the read rule", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const matchingQuery = query(
    collection(guestDb, "donors"),
    where("consentPublicSearch", "==", true),
    where("status", "in", ["Available", "Cooldown"])
  );
  const snapshot = await assertSucceeds(getDocs(matchingQuery));

  assert.deepEqual(snapshot.docs.map(donor => donor.id), ["searchable-donor"]);
  await assertFails(getDocs(query(
    collection(guestDb, "donors"),
    where("consentPublicSearch", "==", true)
  )));
});

test("private request details are limited to their authenticated owner and admin", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const ownerDb = testEnv.authenticatedContext("request-owner", {
    email: "owner@example.com",
    email_verified: true
  }).firestore();
  const otherDb = testEnv.authenticatedContext("other-user", {
    email: "other@example.com",
    email_verified: true
  }).firestore();
  const adminDb = testEnv.authenticatedContext("admin-user", {
    email: "parneet250708@gmail.com",
    email_verified: true,
    admin: true
  }).firestore();

  await assertFails(getDoc(doc(guestDb, "bloodRequests/request-1/private/details")));
  await assertSucceeds(getDoc(doc(ownerDb, "bloodRequests/request-1/private/details")));
  await assertFails(getDoc(doc(otherDb, "bloodRequests/request-1/private/details")));
  await assertSucceeds(getDoc(doc(adminDb, "bloodRequests/request-1/private/details")));
});

test("private request ownership stays private when the public summary has no creator UID", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const ownerDb = testEnv.authenticatedContext("request-owner", {
    email: "owner@example.com",
    email_verified: true
  }).firestore();
  const otherDb = testEnv.authenticatedContext("other-user", {
    email: "other@example.com",
    email_verified: true
  }).firestore();
  const adminDb = testEnv.authenticatedContext("admin-user", {
    email: "parneet250708@gmail.com",
    email_verified: true,
    admin: true
  }).firestore();

  const publicSummary = await assertSucceeds(getDoc(doc(guestDb, "bloodRequests/request-2")));
  assert.equal(publicSummary.data().createdByUid, undefined);
  await assertFails(getDoc(doc(guestDb, "bloodRequests/request-2/private/details")));
  await assertSucceeds(getDoc(doc(ownerDb, "bloodRequests/request-2/private/details")));
  await assertFails(getDoc(doc(otherDb, "bloodRequests/request-2/private/details")));
  await assertSucceeds(getDoc(doc(adminDb, "bloodRequests/request-2/private/details")));
});

test("legacy ownership migration removes the public UID and preserves private ownership", async () => {
  execFileSync(process.execPath, [
    fileURLToPath(new URL("../functions/scripts/migrate-request-ownership.mjs", import.meta.url)),
    "--apply"
  ], {
    encoding: "utf8",
    env: { ...process.env, GCLOUD_PROJECT: projectId }
  });

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const ownerDb = testEnv.authenticatedContext("request-owner", {
    email: "owner@example.com",
    email_verified: true
  }).firestore();
  const publicSummary = await assertSucceeds(getDoc(doc(guestDb, "bloodRequests/request-1")));
  assert.equal(publicSummary.data().createdByUid, undefined);
  assert.equal(publicSummary.data().patientName, undefined);
  assert.equal(publicSummary.data().requesterContact, undefined);
  await assertSucceeds(getDoc(doc(ownerDb, "bloodRequests/request-1/private/details")));

  const conflictingSummary = await assertSucceeds(getDoc(doc(guestDb, "bloodRequests/conflicting-owner")));
  assert.equal(conflictingSummary.data().createdByUid, "request-owner");
  await assertFails(getDoc(doc(ownerDb, "bloodRequests/conflicting-owner/private/details")));
  const otherDb = testEnv.authenticatedContext("other-user", {
    email: "other@example.com",
    email_verified: true
  }).firestore();
  await assertSucceeds(getDoc(doc(otherDb, "bloodRequests/conflicting-owner/private/details")));
});

test("only a verified admin claim may update a blood request status", async () => {
  const userDb = testEnv.authenticatedContext("other-user", {
    email: "other@example.com",
    email_verified: true
  }).firestore();
  const adminDb = testEnv.authenticatedContext("admin-user", {
    email: "parneet250708@gmail.com",
    email_verified: true,
    admin: true
  }).firestore();

  await assertFails(updateDoc(doc(userDb, "bloodRequests/request-1"), {
    status: "Fulfilled",
    updatedAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(doc(adminDb, "bloodRequests/request-1"), {
    status: "Fulfilled",
    updatedAt: serverTimestamp()
  }));
});

test("verified users can read their own private account document only", async () => {
  const ownerDb = testEnv.authenticatedContext("request-owner", {
    email: "owner@example.com",
    email_verified: true
  }).firestore();
  const otherDb = testEnv.authenticatedContext("other-user", {
    email: "other@example.com",
    email_verified: true
  }).firestore();

  await assertSucceeds(getDoc(doc(ownerDb, "users/request-owner")));
  await assertFails(getDoc(doc(otherDb, "users/request-owner")));
});

test("a verified donor can atomically create a private profile and consented search summary", async () => {
  const donorDb = testEnv.authenticatedContext("new-donor", {
    email: "new@example.com",
    email_verified: true
  }).firestore();
  const batch = writeBatch(donorDb);
  const donorProfile = {
    donorId: "new-donor",
    fullName: "Alice Donor",
    age: 30,
    gender: "Female",
    bloodGroup: "O+",
    state: "Punjab",
    city: "Ludhiana",
    pinCode: "141001",
    contactNumber: "9876543210",
    email: "new@example.com",
    lastDonationDate: "",
    status: "Available",
    consentStore: true,
    consentPublicSearch: true,
    totalDonations: 0
  };
  batch.set(doc(donorDb, "users/new-donor"), {
    uid: "new-donor",
    email: "new@example.com",
    displayName: "Alice Donor",
    donorProfile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  batch.set(doc(donorDb, "donors/new-donor"), {
    displayName: "Alice D.",
    bloodGroup: "O+",
    state: "Punjab",
    city: "Ludhiana",
    pinCode: "141001",
    status: "Available",
    consentPublicSearch: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await assertSucceeds(batch.commit());
});

test("a verified donor can atomically add a profile to an existing private account", async () => {
  const donorDb = testEnv.authenticatedContext("existing-donor", {
    email: "existing@example.com",
    email_verified: true
  }).firestore();
  await testEnv.withSecurityRulesDisabled(async context => {
    await context.firestore().doc("users/existing-donor").set({
      uid: "existing-donor",
      email: "existing@example.com",
      displayName: "Existing Donor",
      createdAt: new Date(),
      updatedAt: new Date()
    });
  });

  const donorProfile = {
    donorId: "existing-donor",
    fullName: "Existing Donor",
    age: 30,
    gender: "Female",
    bloodGroup: "O+",
    state: "Punjab",
    city: "Ludhiana",
    pinCode: "141001",
    contactNumber: "9876543210",
    email: "existing@example.com",
    lastDonationDate: "",
    status: "Available",
    consentStore: true,
    consentPublicSearch: true,
    totalDonations: 0
  };
  const batch = writeBatch(donorDb);
  batch.set(doc(donorDb, "users/existing-donor"), {
    donorProfile,
    updatedAt: serverTimestamp()
  }, { merge: true });
  batch.set(doc(donorDb, "donors/existing-donor"), {
    displayName: "Existing D.",
    bloodGroup: donorProfile.bloodGroup,
    state: donorProfile.state,
    city: donorProfile.city,
    pinCode: donorProfile.pinCode,
    status: donorProfile.status,
    consentPublicSearch: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await assertSucceeds(batch.commit());
});

test("clients cannot create request records or edit private request details directly", async () => {
  const ownerDb = testEnv.authenticatedContext("request-owner", {
    email: "owner@example.com",
    email_verified: true
  }).firestore();
  await assertFails(setDoc(doc(ownerDb, "bloodRequests/request-2"), requestSummary));
  await assertFails(updateDoc(doc(ownerDb, "bloodRequests/request-1/private/details"), {
    notes: "Changed without admin approval"
  }));
});

test("contact relay writes require consent and record its server timestamp", async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const contact = {
    requestType: "donor",
    donorId: "searchable-donor",
    requesterUid: null,
    requesterName: "Test Requester",
    patientName: "Test Patient",
    hospitalName: "Test Hospital",
    requesterContact: "9876543210",
    urgency: "Urgent",
    message: "Synthetic emulator request",
    status: "Pending",
    createdAt: serverTimestamp()
  };

  await assertFails(setDoc(doc(guestDb, "contactRequests/without-consent"), contact));
  await assertFails(setDoc(doc(guestDb, "contactRequests/false-consent"), {
    ...contact,
    consentToProcessContact: false,
    consentedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(guestDb, "contactRequests/with-consent"), {
    ...contact,
    consentToProcessContact: true,
    consentedAt: serverTimestamp()
  }));

  let saved;
  await testEnv.withSecurityRulesDisabled(async context => {
    saved = await context.firestore().doc("contactRequests/with-consent").get();
  });
  assert.equal(saved.data().consentToProcessContact, true);
  assert.equal(typeof saved.data().consentedAt.toDate, "function");
});

const callableRequest = {
  requesterName: "Casey Requester",
  patientName: "Private Patient",
  bloodGroup: "B+",
  hospitalName: "City Hospital",
  hospitalCity: "Ludhiana",
  state: "Punjab",
  pinCode: "141001",
  unitsRequired: 2,
  requiredDate: "2026-10-10",
  urgency: "Urgent",
  contactNumber: "9876543210",
  email: "casey@example.com",
  notes: "Please contact the requester.",
  consentToProcessRequest: true,
  idempotencyKey: "b44c341a-e445-4f57-9174-7bc425a07c6d"
};

test("the callable rejects missing or false request consent", async () => {
  await assert.rejects(
    submitBloodRequest({ ...callableRequest, consentToProcessRequest: undefined }),
    error => error.code === "functions/invalid-argument"
  );
  await assert.rejects(
    submitBloodRequest({ ...callableRequest, consentToProcessRequest: false }),
    error => error.code === "functions/invalid-argument"
  );
});

test("the callable stores a public summary and private consented request details", async () => {
  const result = await submitBloodRequest(callableRequest);
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const summary = await assertSucceeds(getDoc(doc(guestDb, "bloodRequests", result.data.id)));

  assert.equal(summary.data().createdByUid, undefined);
  assert.equal(summary.data().patientName, undefined);
  await assertFails(getDoc(doc(guestDb, "bloodRequests", result.data.id, "private", "details")));
  await testEnv.withSecurityRulesDisabled(async context => {
    const privateDetails = await context.firestore()
      .doc(`bloodRequests/${result.data.id}/private/details`)
      .get();
    assert.equal(privateDetails.data().consentToProcessRequest, true);
    assert.ok(privateDetails.data().consentedAt.toDate() instanceof Date);
  });
});

test("the callable returns the original request for a matching retry and rejects key reuse with changed data", async () => {
  const first = await submitBloodRequest(callableRequest);
  const retry = await submitBloodRequest(callableRequest);

  assert.equal(retry.data.id, first.data.id);
  await assert.rejects(
    submitBloodRequest({ ...callableRequest, requesterName: "Different Requester" }),
    error => error.code === "functions/failed-precondition"
  );
  const requests = await getDocs(collection(testEnv.unauthenticatedContext().firestore(), "bloodRequests"));
  assert.equal(requests.docs.filter(document => document.id.startsWith("LL-REQ-")).length, 1);
});

test("authenticated request owners retain private access and account deletion finds indexed requests", async () => {
  const auth = getAuth(functionsApp);
  const email = `owner-${Date.now()}@example.com`;
  const credential = await createUserWithEmailAndPassword(auth, email, "test-password-123");
  const result = await submitBloodRequest(callableRequest);
  const ownerDb = testEnv.authenticatedContext(credential.user.uid, {
    email,
    email_verified: true
  }).firestore();

  await assertSucceeds(
    getDoc(doc(ownerDb, "bloodRequests", result.data.id, "private", "details"))
  );
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await db.doc("bloodRequests/legacy-owned").set({
      ...requestSummary,
      createdByUid: credential.user.uid
    });
    await db.doc("bloodRequests/legacy-owned/private/details").set({
      requesterName: "Legacy Owner",
      patientName: "Legacy Patient"
    });
    await db.doc("bloodRequests/conflicting-owned").set({
      ...requestSummary,
      createdByUid: credential.user.uid
    });
    await db.doc("bloodRequests/conflicting-owned/private/details").set({
      ownerUid: "different-owner",
      patientName: "Keep private owner data"
    });
    await db.doc(`users/${credential.user.uid}/privateRequestIndex/index-conflicting`).set({});
    await db.doc("bloodRequests/index-conflicting").set({
      bloodGroup: "O+",
      status: "Pending"
    });
    await db.doc("bloodRequests/index-conflicting/private/details").set({
      ownerUid: "different-owner",
      patientName: "Keep indexed private owner data"
    });
    const index = await db
      .doc(`users/${credential.user.uid}/privateRequestIndex/${result.data.id}`)
      .get();
    assert.equal(index.exists, true);
  });

  await deleteMyAccount();
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    const [
      summary,
      privateDetails,
      index,
      legacySummary,
      legacyDetails,
      conflictingSummary,
      conflictingDetails,
      conflictingIndex,
      indexedSummary,
      indexedDetails
    ] = await Promise.all([
      db.doc(`bloodRequests/${result.data.id}`).get(),
      db.doc(`bloodRequests/${result.data.id}/private/details`).get(),
      db.doc(`users/${credential.user.uid}/privateRequestIndex/${result.data.id}`).get(),
      db.doc("bloodRequests/legacy-owned").get(),
      db.doc("bloodRequests/legacy-owned/private/details").get(),
      db.doc("bloodRequests/conflicting-owned").get(),
      db.doc("bloodRequests/conflicting-owned/private/details").get(),
      db.doc(`users/${credential.user.uid}/privateRequestIndex/index-conflicting`).get(),
      db.doc("bloodRequests/index-conflicting").get(),
      db.doc("bloodRequests/index-conflicting/private/details").get()
    ]);
    assert.equal(summary.exists, false);
    assert.equal(privateDetails.exists, false);
    assert.equal(index.exists, false);
    assert.equal(legacySummary.exists, false);
    assert.equal(legacyDetails.exists, false);
    assert.equal(conflictingSummary.exists, true);
    assert.equal(conflictingDetails.data().ownerUid, "different-owner");
    assert.equal(conflictingIndex.exists, false);
    assert.equal(indexedSummary.exists, true);
    assert.equal(indexedDetails.data().ownerUid, "different-owner");
  });
  await signOut(auth);
});

test("guest blood-request submissions are rate limited", async () => {
  for (let index = 0; index < 5; index += 1) {
    await submitBloodRequest({
      ...callableRequest,
      requesterName: `Guest Requester ${index}`,
      idempotencyKey: randomUUID()
    });
  }
  await assert.rejects(
    submitBloodRequest({
      ...callableRequest,
      requesterName: "Guest Requester 6",
      idempotencyKey: randomUUID()
    }),
    error => error.code === "functions/resource-exhausted"
  );
});

test("the callable rejects requests without an App Check token", async () => {
  await assert.rejects(
    unattestedSubmitBloodRequest(callableRequest),
    error => error.code === "functions/unauthenticated"
  );
});
