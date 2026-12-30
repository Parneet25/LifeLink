/**
 * Cloud Firestore data access layer.
 * Public collections contain only search/tracking summaries; personal fields stay private.
 */

import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { auth, db, functions, getFirebaseErrorMessage } from "./firebase-config.js";

const VALID_BLOOD_GROUPS = new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);
const VALID_REQUEST_STATUSES = new Set(["Pending", "In Progress", "Fulfilled", "Cancelled"]);
const VALID_CONTACT_STATUSES = new Set(["Accepted", "Declined", "Completed"]);

function snapshotRecord(snapshot) {
  const data = snapshot.data();
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value.toDate === "function") {
      data[key] = value.toDate().toISOString();
    }
  }
  return { id: snapshot.id, ...data };
}

function donorPrivateProfile(record) {
  const fields = [
    "donorId", "fullName", "age", "gender", "bloodGroup", "state", "city",
    "pinCode", "contactNumber", "email", "lastDonationDate", "status",
    "consentStore", "consentPublicSearch", "totalDonations"
  ];
  return Object.fromEntries(fields.filter(field => field in record).map(field => [field, record[field]]));
}

function normalizedName(name) {
  const parts = String(name || "").trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || "LifeLink donor";
}

function validateDonor(data) {
  if (!data.fullName || data.fullName.trim().length < 3 || data.fullName.trim().length > 100) {
    throw new Error("Enter your full name (3 to 100 characters).");
  }
  if (!Number.isInteger(Number(data.age)) || Number(data.age) < 18 || Number(data.age) > 65) {
    throw new Error("Donors must be between 18 and 65 years old.");
  }
  if (!VALID_BLOOD_GROUPS.has(data.bloodGroup)) throw new Error("Select a valid blood group.");
  if (!data.state || data.state.length > 80 || !data.city || data.city.trim().length > 100) {
    throw new Error("Enter a valid state and city.");
  }
  if ((data.gender || "").length > 40) throw new Error("Gender information must be 40 characters or fewer.");
  if (!/^[1-9]\d{5}$/.test(data.pinCode || "")) throw new Error("Enter a valid 6-digit postal PIN code.");
  if (!/^[6-9]\d{9}$/.test(data.contactNumber || "")) throw new Error("Enter a valid 10-digit Indian mobile number.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "") || data.email.length > 254) {
    throw new Error("Enter a valid email address.");
  }
  if (data.lastDonationDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.lastDonationDate)) {
    throw new Error("Enter a valid last donation date.");
  }
  if (data.consentStore !== true) throw new Error("Consent to secure donor record storage is required.");
}

function validateBloodRequest(data) {
  if (!data.requesterName || !data.patientName || !data.hospitalName || !data.hospitalCity ||
      data.requesterName.length > 100 || data.patientName.length > 100 ||
      data.hospitalName.length > 150 || data.hospitalCity.length > 100 ||
      !data.state || data.state.length > 80) {
    throw new Error("Complete the required requester, patient, hospital, and city fields.");
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.idempotencyKey || "")) {
    throw new Error("Refresh the request form and try again.");
  }
  if (!VALID_BLOOD_GROUPS.has(data.bloodGroup)) throw new Error("Select a valid blood group.");
  if (!Number.isInteger(Number(data.unitsRequired)) || Number(data.unitsRequired) < 1 || Number(data.unitsRequired) > 10) {
    throw new Error("Units required must be between 1 and 10.");
  }
  if (data.consentToProcessRequest !== true) {
    throw new Error("Consent to process this blood request is required.");
  }
  if (!/^[6-9]\d{9}$/.test(data.contactNumber || "")) throw new Error("Enter a valid 10-digit Indian mobile number.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.requiredDate || "")) throw new Error("Enter a valid required date.");
  if (!["Emergency", "Urgent", "Routine"].includes(data.urgency)) throw new Error("Select a valid urgency.");
  if (data.pinCode && !/^[1-9]\d{5}$/.test(data.pinCode)) throw new Error("Enter a valid 6-digit postal PIN code.");
  if (data.email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 254)) {
    throw new Error("Enter a valid email address.");
  }
  if ((data.notes || "").length > 1000) throw new Error("Request notes must be 1,000 characters or fewer.");
}

class LifeLinkDatabase {
  currentUser() {
    return window.LifeLinkAuth?.getCurrentUser() || null;
  }

  isAdmin() {
    return !!window.LifeLinkAuth?.isAdmin();
  }

  async getDonors(filters = {}, { includePrivate = false } = {}) {
    try {
      const donorCollection = collection(db, "donors");
      const donorQuery = this.isAdmin()
        ? query(donorCollection)
        : query(
          donorCollection,
          where("consentPublicSearch", "==", true),
          where("status", "in", ["Available", "Cooldown"])
        );
      const snapshot = await getDocs(donorQuery);
      let donors = snapshot.docs.map(snapshotRecord);

      if (includePrivate) {
        if (!this.isAdmin()) throw new Error("Only an administrator can access private donor details.");
        donors = await Promise.all(donors.map(async donor => {
          const privateSnapshot = await getDoc(doc(db, "users", donor.id));
          const privateProfile = privateSnapshot.exists() ? privateSnapshot.data().donorProfile : null;
          return privateProfile
            ? {
              ...donor,
              ...privateProfile,
              id: donor.id,
              status: donor.status,
              displayId: `LL-DNR-${donor.id.slice(0, 8).toUpperCase()}`
            }
            : donor;
        }));
      } else {
        donors = donors.map(donor => ({ ...donor, fullName: donor.displayName }));
      }

      return donors.filter(donor => {
        if (filters.onlyDiscoverable && donor.consentPublicSearch !== true) return false;
        if (filters.bloodGroup && filters.bloodGroup !== "ALL" && donor.bloodGroup !== filters.bloodGroup) return false;
        if (filters.state && filters.state !== "ALL" && donor.state.toLowerCase() !== filters.state.toLowerCase()) return false;
        if (filters.city && !donor.city.toLowerCase().includes(filters.city.trim().toLowerCase())) return false;
        if (filters.pinCode && !String(donor.pinCode || "").includes(filters.pinCode.trim())) return false;
        if (filters.availability && filters.availability !== "ALL" && donor.status !== filters.availability) return false;
        return true;
      });
    } catch (error) {
      console.error("Could not load donor records:", error);
      throw new Error(getFirebaseErrorMessage(error, "Donor search failed. Check your connection and try again."));
    }
  }

  async getDonorById(id) {
    try {
      const donorSnapshot = await getDoc(doc(db, "donors", id));
      if (!donorSnapshot.exists()) return null;
      const donor = snapshotRecord(donorSnapshot);
      const user = this.currentUser();
      if (!this.isAdmin() && (!user || user.id !== id)) {
        return { ...donor, fullName: donor.displayName };
      }

      const privateSnapshot = await getDoc(doc(db, "users", id));
      const privateProfile = privateSnapshot.exists() ? privateSnapshot.data().donorProfile : null;
      return privateProfile
        ? {
          ...donor,
          ...privateProfile,
          id,
          status: donor.status,
          displayId: `LL-DNR-${id.slice(0, 8).toUpperCase()}`
        }
        : { ...donor, fullName: donor.displayName };
    } catch (error) {
      console.error("Could not load donor profile:", error);
      throw new Error(getFirebaseErrorMessage(error, "Donor profile could not be loaded."));
    }
  }

  async createDonor(donorData) {
    validateDonor(donorData);
    const user = auth.currentUser;
    if (!user) throw new Error("Sign in before registering a donor profile.");
    if (!user.emailVerified) throw new Error("Verify your email address before creating a donor profile.");

    const donorId = user.uid;
    const userRef = doc(db, "users", donorId);
    const donorRef = doc(db, "donors", donorId);

    try {
      const [existingDonor, userSnapshot] = await Promise.all([getDoc(donorRef), getDoc(userRef)]);
      if (existingDonor.exists() || (userSnapshot.exists() && userSnapshot.data().donorProfile)) {
        throw new Error("A donor profile already exists for this account.");
      }

      const profile = {
        donorId,
        fullName: donorData.fullName.trim(),
        age: Number(donorData.age),
        gender: donorData.gender || "Prefer not to say",
        bloodGroup: donorData.bloodGroup,
        state: donorData.state,
        city: donorData.city.trim(),
        pinCode: donorData.pinCode.trim(),
        contactNumber: donorData.contactNumber.trim(),
        email: user.email,
        lastDonationDate: donorData.lastDonationDate || "",
        status: "Available",
        consentStore: true,
        consentPublicSearch: donorData.consentPublicSearch === true,
        totalDonations: 0
      };
      const now = new Date().toISOString();
      const batch = writeBatch(db);
      batch.set(userRef, {
        uid: donorId,
        email: user.email,
        displayName: profile.fullName,
        donorProfile: profile,
        ...(userSnapshot.exists() ? {} : { createdAt: serverTimestamp() }),
        updatedAt: serverTimestamp()
      }, { merge: true });
      batch.set(donorRef, {
        displayName: normalizedName(profile.fullName),
        bloodGroup: profile.bloodGroup,
        state: profile.state,
        city: profile.city,
        pinCode: profile.consentPublicSearch ? profile.pinCode : "",
        status: profile.status,
        consentPublicSearch: profile.consentPublicSearch,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      await batch.commit();
      await window.LifeLinkAuth.refreshUserProfile();

      return {
        id: donorId,
        displayId: `LL-DNR-${donorId.slice(0, 8).toUpperCase()}`,
        ...profile,
        displayName: normalizedName(profile.fullName),
        createdAt: now
      };
    } catch (error) {
      console.error("Could not register donor:", error);
      if (error.message === "A donor profile already exists for this account.") throw error;
      throw new Error(getFirebaseErrorMessage(error, "Donor registration failed. Please try again."));
    }
  }

  async updateDonor(id, updates) {
    const user = this.currentUser();
    const isOwner = !!user && user.id === id;
    if (!isOwner && !this.isAdmin()) throw new Error("You are not allowed to update this donor profile.");
    if (!isOwner && Object.keys(updates).some(key => key !== "status")) {
      throw new Error("Administrators may only update donor availability from this screen.");
    }

    try {
      const donor = await this.getDonorById(id);
      if (!donor) throw new Error("Donor profile not found.");
      const publicUpdates = { updatedAt: serverTimestamp() };
      const privateUpdates = { ...donorPrivateProfile(donor), ...updates, donorId: id };
      validateDonor(privateUpdates);
      if (isOwner) {
        if (updates.fullName) publicUpdates.displayName = normalizedName(updates.fullName);
        for (const field of ["bloodGroup", "state", "city", "status", "consentPublicSearch"]) {
          if (field in updates) publicUpdates[field] = updates[field];
        }
        if ("pinCode" in updates || "consentPublicSearch" in updates) {
          publicUpdates.pinCode = privateUpdates.consentPublicSearch ? privateUpdates.pinCode : "";
        }
      } else if ("status" in updates) {
        publicUpdates.status = updates.status;
      }

      const batch = writeBatch(db);
      batch.update(doc(db, "donors", id), publicUpdates);
      if (isOwner) {
        batch.update(doc(db, "users", id), {
          donorProfile: privateUpdates,
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      return { ...privateUpdates, id, ...publicUpdates, updatedAt: new Date().toISOString() };
    } catch (error) {
      console.error("Could not update donor:", error);
      if (error.message === "Donor profile not found." || error.message.includes("not allowed")) throw error;
      throw new Error(getFirebaseErrorMessage(error, "Donor profile could not be updated."));
    }
  }

  async deleteDonor(id) {
    if (!this.isAdmin() && this.currentUser()?.id !== id) {
      throw new Error("You are not allowed to delete this donor profile.");
    }

    try {
      const contacts = await getDocs(query(collection(db, "contactRequests"), where("donorId", "==", id)));
      const refs = contacts.docs.map(contact => contact.ref);
      refs.push(doc(db, "donors", id), doc(db, "users", id));
      for (let start = 0; start < refs.length; start += 450) {
        const batch = writeBatch(db);
        refs.slice(start, start + 450).forEach(ref => batch.delete(ref));
        await batch.commit();
      }
      return true;
    } catch (error) {
      console.error("Could not delete donor profile:", error);
      throw new Error(getFirebaseErrorMessage(error, "Donor profile could not be deleted."));
    }
  }

  async toggleDonorAvailability(id) {
    const donor = await this.getDonorById(id);
    if (!donor) throw new Error("Donor profile not found.");
    const status = donor.status === "Available" ? "Cooldown" : "Available";
    return this.updateDonor(id, { status });
  }

  async logDonation(id, donationDate = new Date().toISOString().slice(0, 10)) {
    const donor = await this.getDonorById(id);
    if (!donor) throw new Error("Donor profile not found.");
    return this.updateDonor(id, {
      lastDonationDate: donationDate,
      status: "Cooldown",
      totalDonations: (donor.totalDonations || 0) + 1
    });
  }

  async recordCompletedDonation(contactId, donorId) {
    if (this.currentUser()?.id !== donorId) throw new Error("Only the donor can record their donation.");
    const [donor, contactSnapshot] = await Promise.all([
      this.getDonorById(donorId),
      getDoc(doc(db, "contactRequests", contactId))
    ]);
    if (!donor || !contactSnapshot.exists()) throw new Error("Donor or contact request not found.");
    const contact = snapshotRecord(contactSnapshot);
    if (contact.donorId !== donorId || contact.status !== "Accepted" || contact.requestType !== "donor") {
      throw new Error("This contact request is not ready to be marked complete.");
    }

    const profile = {
      ...donorPrivateProfile(donor),
      lastDonationDate: new Date().toISOString().slice(0, 10),
      status: "Cooldown",
      totalDonations: (donor.totalDonations || 0) + 1
    };
    const batch = writeBatch(db);
    batch.update(doc(db, "contactRequests", contactId), {
      status: "Completed",
      updatedAt: serverTimestamp()
    });
    batch.update(doc(db, "users", donorId), {
      donorProfile: profile,
      updatedAt: serverTimestamp()
    });
    batch.update(doc(db, "donors", donorId), {
      status: "Cooldown",
      updatedAt: serverTimestamp()
    });
    await batch.commit();
    return profile;
  }

  async getBloodRequests(filters = {}, { includePrivate = false } = {}) {
    try {
      const snapshot = await getDocs(collection(db, "bloodRequests"));
      let requests = snapshot.docs.map(snapshotRecord);
      if (includePrivate) {
        if (!this.isAdmin()) throw new Error("Only an administrator can access private request details.");
        requests = await Promise.all(requests.map(async request => {
          const privateSnapshot = await getDoc(doc(db, "bloodRequests", request.id, "private", "details"));
          if (!privateSnapshot.exists()) return request;
          const privateDetails = privateSnapshot.data();
          for (const [key, value] of Object.entries(privateDetails)) {
            if (value && typeof value.toDate === "function") privateDetails[key] = value.toDate().toISOString();
          }
          return { ...request, ...privateDetails };
        }));
      }

      return requests.filter(request => {
        if (filters.status && filters.status !== "ALL" && request.status !== filters.status) return false;
        if (filters.urgency && filters.urgency !== "ALL" && request.urgency !== filters.urgency) return false;
        if (filters.bloodGroup && filters.bloodGroup !== "ALL" && request.bloodGroup !== filters.bloodGroup) return false;
        if (filters.city && !request.hospitalCity.toLowerCase().includes(filters.city.trim().toLowerCase())) return false;
        return true;
      }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.error("Could not load blood requests:", error);
      throw new Error(getFirebaseErrorMessage(error, "Blood requests could not be loaded."));
    }
  }

  async getBloodRequestById(id) {
    try {
      const snapshot = await getDoc(doc(db, "bloodRequests", id));
      return snapshot.exists() ? snapshotRecord(snapshot) : null;
    } catch (error) {
      console.error("Could not track blood request:", error);
      throw new Error(getFirebaseErrorMessage(error, "Request tracking could not reach Cloud Firestore."));
    }
  }

  async createBloodRequest(data) {
    validateBloodRequest(data);
    try {
      const submitRequest = httpsCallable(functions, "submitBloodRequest");
      const result = await submitRequest(data);
      return result.data;
    } catch (error) {
      console.error("Could not submit blood request:", error);
      if (error.code === "functions/invalid-argument") throw new Error(error.message);
      throw new Error(getFirebaseErrorMessage(error, "Blood request submission failed. Please try again."));
    }
  }

  async updateBloodRequestStatus(id, newStatus) {
    if (!this.isAdmin()) throw new Error("Only the authorized administrator can update request statuses.");
    if (!VALID_REQUEST_STATUSES.has(newStatus)) throw new Error("Select a valid request status.");
    try {
      await updateDoc(doc(db, "bloodRequests", id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      return { id, status: newStatus, updatedAt: new Date().toISOString() };
    } catch (error) {
      console.error("Could not update request status:", error);
      throw new Error(getFirebaseErrorMessage(error, "Request status could not be updated."));
    }
  }

  async getContactRequests(donorId = null) {
    const user = this.currentUser();
    if (donorId && (!user || (!this.isAdmin() && user.id !== donorId))) {
      throw new Error("You are not allowed to read this donor's contact requests.");
    }
    if (!donorId && !this.isAdmin()) throw new Error("Only the administrator can list all contact requests.");

    try {
      const contactsQuery = donorId
        ? query(collection(db, "contactRequests"), where("donorId", "==", donorId))
        : query(collection(db, "contactRequests"));
      const snapshot = await getDocs(contactsQuery);
      return snapshot.docs.map(snapshotRecord)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.error("Could not load contact requests:", error);
      throw new Error(getFirebaseErrorMessage(error, "Contact requests could not be loaded."));
    }
  }

  async createContactRequest(data) {
    if (!data.donorId) throw new Error("Select a donor before sending a request.");
    if (data.consentToProcessContact !== true) {
      throw new Error("Consent to process this contact request is required.");
    }
    if (!data.requesterName || !data.patientName || !data.hospitalName ||
        data.requesterName.length > 100 || data.patientName.length > 100 || data.hospitalName.length > 150) {
      throw new Error("Complete the required contact request fields.");
    }
    if (!/^[6-9]\d{9}$/.test((data.requesterContact || "").trim())) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }
    if (!["Emergency", "Urgent", "Routine"].includes(data.urgency || "Urgent")) {
      throw new Error("Select a valid urgency.");
    }
    if ((data.message || "").length > 1000) throw new Error("Your message must be 1,000 characters or fewer.");

    const user = auth.currentUser;
    const contact = {
      requestType: "donor",
      donorId: data.donorId,
      requesterUid: user ? user.uid : null,
      requesterName: data.requesterName.trim(),
      patientName: data.patientName.trim(),
      hospitalName: data.hospitalName.trim(),
      requesterContact: data.requesterContact.trim(),
      urgency: data.urgency || "Urgent",
      message: (data.message || "Emergency blood donation request.").trim(),
      status: "Pending",
      createdAt: serverTimestamp(),
      consentToProcessContact: true,
      consentedAt: serverTimestamp()
    };

    try {
      const reference = await addDoc(collection(db, "contactRequests"), contact);
      return { id: reference.id, ...contact, createdAt: new Date().toISOString() };
    } catch (error) {
      console.error("Could not send contact request:", error);
      throw new Error(getFirebaseErrorMessage(error, "The donor request could not be sent."));
    }
  }

  async createVolunteerInterest(requestId) {
    const user = auth.currentUser;
    if (!user) throw new Error("Sign in before volunteering for a blood request.");
    const donor = await this.getDonorById(user.uid);
    if (!donor) throw new Error("Register a donor profile before volunteering.");
    if (donor.status !== "Available") throw new Error("Your donor profile is not currently available.");
    const request = await this.getBloodRequestById(requestId);
    if (!request || request.status !== "Pending") throw new Error("This blood request is no longer accepting volunteers.");

    const reference = doc(db, "contactRequests", `vol_${user.uid}_${requestId}`);
    const existing = await getDoc(reference);
    if (existing.exists()) throw new Error("You have already volunteered for this request.");

    const record = {
      requestType: "volunteer",
      donorId: user.uid,
      requesterUid: user.uid,
      bloodRequestId: requestId,
      requesterName: donor.fullName,
      patientName: "",
      hospitalName: request.hospitalName,
      requesterContact: donor.contactNumber,
      urgency: request.urgency,
      message: `Volunteer interest for ${requestId}.`,
      status: "Pending",
      createdAt: serverTimestamp(),
      consentToProcessContact: true,
      consentedAt: serverTimestamp()
    };
    try {
      await setDoc(reference, record);
      return { id: reference.id, ...record, createdAt: new Date().toISOString() };
    } catch (error) {
      console.error("Could not record donor volunteer interest:", error);
      throw new Error(getFirebaseErrorMessage(error, "Your volunteer interest could not be recorded."));
    }
  }

  async updateContactRequestStatus(id, newStatus) {
    if (!VALID_CONTACT_STATUSES.has(newStatus)) throw new Error("Select a valid contact request status.");
    try {
      await updateDoc(doc(db, "contactRequests", id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      return { id, status: newStatus };
    } catch (error) {
      console.error("Could not update contact request:", error);
      throw new Error(getFirebaseErrorMessage(error, "Contact request status could not be updated."));
    }
  }

  async getImpactStats() {
    const donors = await this.getDonors({}, { includePrivate: this.isAdmin() });
    const requests = await this.getBloodRequests();
    const citySet = new Set();
    donors.forEach(donor => { if (donor.city) citySet.add(donor.city.toLowerCase().trim()); });
    requests.forEach(request => { if (request.hospitalCity) citySet.add(request.hospitalCity.toLowerCase().trim()); });

    return {
      totalDonors: donors.length,
      activeDonors: donors.filter(donor => donor.status === "Available").length,
      totalRequests: requests.length,
      fulfilledRequests: requests.filter(request => request.status === "Fulfilled").length,
      pendingRequests: requests.filter(request => request.status === "Pending" || request.status === "In Progress").length,
      citiesCovered: citySet.size
    };
  }
}

window.LifeLinkDB = new LifeLinkDatabase();

export { LifeLinkDatabase };
