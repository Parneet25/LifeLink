/**
 * LIFELINK — DATA ACCESS LAYER & LOCAL DATABASE ENGINE
 * BTech CSE326 Academic Capstone Project
 * Provides persistent storage with realistic Indian healthcare seed data,
 * dynamic metrics calculation, and Firebase Cloud sync points.
 */

class LifeLinkDatabase {
  constructor() {
    this.storageKeys = LIFELINK_CONFIG.STORAGE_KEYS;
    this.initDatabase();
  }

  initDatabase() {
    // Check if initial seeding is required
    if (!localStorage.getItem(this.storageKeys.DONORS)) {
      this.seedInitialData();
    }
    this.migrateLegacyPunjabRegion();
  }

  migrateLegacyPunjabRegion() {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    const legacyDemoDonor = donors.find(donor => donor.id === "LL-DNR-1009");
    if (legacyDemoDonor && legacyDemoDonor.state === "Punjab & Haryana" && legacyDemoDonor.city === "Chandigarh") {
      legacyDemoDonor.state = "Chandigarh";
      localStorage.setItem(this.storageKeys.DONORS, JSON.stringify(donors));
    }
  }

  /**
   * Generates realistic seed data for Indian cities, donors, requests, and accounts
   */
  seedInitialData() {
    const seedDonors = [
      {
        id: "LL-DNR-1001",
        fullName: "Rahul Verma",
        age: 26,
        gender: "Male",
        bloodGroup: "O+",
        state: "Maharashtra",
        city: "Mumbai",
        pinCode: "400001",
        contactNumber: "9820123456",
        email: "rahul.verma@example.com",
        lastDonationDate: "2026-07-15",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 4,
        createdAt: "2026-01-10T10:00:00Z"
      },
      {
        id: "LL-DNR-1002",
        fullName: "Priya Sharma",
        age: 24,
        gender: "Female",
        bloodGroup: "A+",
        state: "Delhi NCR",
        city: "New Delhi",
        pinCode: "110001",
        contactNumber: "9811234567",
        email: "priya.sharma@example.com",
        lastDonationDate: "2026-08-20",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 3,
        createdAt: "2026-02-14T11:30:00Z"
      },
      {
        id: "LL-DNR-1003",
        fullName: "Anand Sundaram",
        age: 32,
        gender: "Male",
        bloodGroup: "B+",
        state: "Karnataka",
        city: "Bengaluru",
        pinCode: "560001",
        contactNumber: "9845012345",
        email: "anand.s@example.com",
        lastDonationDate: "2026-10-18",
        status: "Cooldown", // within 90 days cooldown
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 6,
        createdAt: "2026-02-28T09:15:00Z"
      },
      {
        id: "LL-DNR-1004",
        fullName: "Sneha Nair",
        age: 28,
        gender: "Female",
        bloodGroup: "O-", // Rare universal donor
        state: "Kerala",
        city: "Kochi",
        pinCode: "682001",
        contactNumber: "9745123456",
        email: "sneha.nair@example.com",
        lastDonationDate: "2026-05-10",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 5,
        createdAt: "2026-03-05T14:20:00Z"
      },
      {
        id: "LL-DNR-1005",
        fullName: "Dr. Vikram Rao",
        age: 36,
        gender: "Male",
        bloodGroup: "AB+",
        state: "Telangana",
        city: "Hyderabad",
        pinCode: "500001",
        contactNumber: "9989012345",
        email: "vikram.rao@example.com",
        lastDonationDate: "2026-06-25",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 8,
        createdAt: "2026-03-12T08:45:00Z"
      },
      {
        id: "LL-DNR-1006",
        fullName: "Kavita Reddy",
        age: 29,
        gender: "Female",
        bloodGroup: "AB-", // Rare
        state: "Tamil Nadu",
        city: "Chennai",
        pinCode: "600001",
        contactNumber: "9840123456",
        email: "kavita.r@example.com",
        lastDonationDate: "2026-07-02",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 2,
        createdAt: "2026-03-20T16:10:00Z"
      },
      {
        id: "LL-DNR-1007",
        fullName: "Arjun Banerjee",
        age: 30,
        gender: "Male",
        bloodGroup: "A-",
        state: "West Bengal",
        city: "Kolkata",
        pinCode: "700001",
        contactNumber: "9830123456",
        email: "arjun.b@example.com",
        lastDonationDate: "2026-04-18",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 3,
        createdAt: "2026-04-02T12:00:00Z"
      },
      {
        id: "LL-DNR-1008",
        fullName: "Meera Patel",
        age: 27,
        gender: "Female",
        bloodGroup: "B-",
        state: "Gujarat",
        city: "Ahmedabad",
        pinCode: "380001",
        contactNumber: "9825012345",
        email: "meera.patel@example.com",
        lastDonationDate: "2026-08-01",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 2,
        createdAt: "2026-04-10T10:30:00Z"
      },
      {
        id: "LL-DNR-1009",
        fullName: "Harpreet Singh",
        age: 34,
        gender: "Male",
        bloodGroup: "B+",
        state: "Chandigarh",
        city: "Chandigarh",
        pinCode: "160017",
        contactNumber: "9814012345",
        email: "harpreet.s@example.com",
        lastDonationDate: "2026-03-12",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 7,
        createdAt: "2026-04-15T15:40:00Z"
      },
      {
        id: "LL-DNR-1010",
        fullName: "Rohan Deshmukh",
        age: 25,
        gender: "Male",
        bloodGroup: "O+",
        state: "Maharashtra",
        city: "Pune",
        pinCode: "411001",
        contactNumber: "9822012345",
        email: "rohan.d@example.com",
        lastDonationDate: "2026-09-05",
        status: "Cooldown",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 3,
        createdAt: "2026-04-20T11:15:00Z"
      },
      {
        id: "LL-DNR-1011",
        fullName: "Pooja Mishra",
        age: 23,
        gender: "Female",
        bloodGroup: "A+",
        state: "Uttar Pradesh",
        city: "Lucknow",
        pinCode: "226001",
        contactNumber: "9415012345",
        email: "pooja.m@example.com",
        lastDonationDate: "2026-06-14",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 1,
        createdAt: "2026-05-01T13:20:00Z"
      },
      {
        id: "LL-DNR-1012",
        fullName: "Manish Rathore",
        age: 31,
        gender: "Male",
        bloodGroup: "O-",
        state: "Rajasthan",
        city: "Jaipur",
        pinCode: "302001",
        contactNumber: "9414012345",
        email: "manish.r@example.com",
        lastDonationDate: "2026-02-10",
        status: "Available",
        consentStore: true,
        consentPublicSearch: true,
        totalDonations: 5,
        createdAt: "2026-05-11T09:00:00Z"
      }
    ];

    const seedBloodRequests = [
      {
        id: "LL-REQ-7101",
        requesterName: "Sunil Kapoor",
        patientName: "Aarav Kapoor",
        bloodGroup: "O-",
        hospitalName: "AIIMS New Delhi",
        hospitalCity: "New Delhi",
        state: "Delhi NCR",
        pinCode: "110029",
        unitsRequired: 2,
        requiredDate: "2026-11-06",
        urgency: "Emergency",
        contactNumber: "9810112233",
        email: "sunil.kapoor@example.com",
        notes: "Accidental trauma case in ICU Ward 4. Immediate requirement.",
        status: "In Progress",
        createdAt: "2026-11-04T18:30:00Z"
      },
      {
        id: "LL-REQ-7102",
        requesterName: "Deepa Menon",
        patientName: "Radha Menon",
        bloodGroup: "B+",
        hospitalName: "Tata Memorial Hospital",
        hospitalCity: "Mumbai",
        state: "Maharashtra",
        pinCode: "400012",
        unitsRequired: 3,
        requiredDate: "2026-11-07",
        urgency: "Urgent",
        contactNumber: "9820556677",
        email: "deepa.m@example.com",
        notes: "Scheduled surgery on Friday morning. Replacement blood required.",
        status: "Pending",
        createdAt: "2026-11-05T07:15:00Z"
      },
      {
        id: "LL-REQ-7103",
        requesterName: "Karthik Raja",
        patientName: "Karthik Raja",
        bloodGroup: "A+",
        hospitalName: "Apollo Hospital, Greams Road",
        hospitalCity: "Chennai",
        state: "Tamil Nadu",
        pinCode: "600006",
        unitsRequired: 1,
        requiredDate: "2026-11-05",
        urgency: "Emergency",
        contactNumber: "9840998877",
        email: "karthik.raja@example.com",
        notes: "Cardiac surgery patient requiring fresh platelet unit.",
        status: "In Progress",
        createdAt: "2026-11-05T09:40:00Z"
      },
      {
        id: "LL-REQ-7104",
        requesterName: "Amit Shah",
        patientName: "Hitesh Shah",
        bloodGroup: "AB-",
        hospitalName: "Civil Hospital",
        hospitalCity: "Ahmedabad",
        state: "Gujarat",
        pinCode: "380016",
        unitsRequired: 2,
        requiredDate: "2026-11-04",
        urgency: "Urgent",
        contactNumber: "9825112244",
        email: "amit.shah@example.com",
        notes: "Rare blood group emergency for thalassemia major patient.",
        status: "Fulfilled",
        createdAt: "2026-11-03T11:20:00Z"
      },
      {
        id: "LL-REQ-7105",
        requesterName: "Naveen Reddy",
        patientName: "Suma Reddy",
        bloodGroup: "O+",
        hospitalName: "KIMS Hospital, Secunderabad",
        hospitalCity: "Hyderabad",
        state: "Telangana",
        pinCode: "500003",
        unitsRequired: 2,
        requiredDate: "2026-11-03",
        urgency: "Routine",
        contactNumber: "9989334455",
        email: "naveen.reddy@example.com",
        notes: "Maternity delivery planned. Arranging backup units.",
        status: "Fulfilled",
        createdAt: "2026-11-01T15:00:00Z"
      },
      {
        id: "LL-REQ-7106",
        requesterName: "Swati Sengupta",
        patientName: "Debashis Sengupta",
        bloodGroup: "A-",
        hospitalName: "AMRI Hospital Dhakuria",
        hospitalCity: "Kolkata",
        state: "West Bengal",
        pinCode: "700029",
        unitsRequired: 1,
        requiredDate: "2026-11-08",
        urgency: "Routine",
        contactNumber: "9830887766",
        email: "swati.s@example.com",
        notes: "Orthopedic hip replacement planned.",
        status: "Pending",
        createdAt: "2026-11-04T12:10:00Z"
      }
    ];

    const seedContactRequests = [
      {
        id: "LL-CON-501",
        donorId: "LL-DNR-1002",
        donorName: "Priya Sharma",
        requesterName: "Sunil Kapoor",
        patientName: "Aarav Kapoor",
        hospitalName: "AIIMS New Delhi",
        urgency: "Emergency",
        requesterContact: "9810112233",
        message: "Urgent O- / A+ compatible blood needed for ICU case.",
        status: "Accepted",
        createdAt: "2026-11-04T19:00:00Z"
      },
      {
        id: "LL-CON-502",
        donorId: "LL-DNR-1001",
        donorName: "Rahul Verma",
        requesterName: "Deepa Menon",
        patientName: "Radha Menon",
        hospitalName: "Tata Memorial Hospital",
        urgency: "Urgent",
        requesterContact: "9820556677",
        message: "Requesting voluntary donation for upcoming surgery.",
        status: "Pending",
        createdAt: "2026-11-05T08:00:00Z"
      },
      {
        id: "LL-CON-503",
        donorId: "LL-DNR-1002",
        donorName: "Priya Sharma",
        requesterName: "Meenakshi Sundaram",
        patientName: "Kavya Sundaram",
        hospitalName: "Max Super Speciality Hospital, Saket",
        urgency: "Urgent",
        requesterContact: "9811998877",
        message: "Urgent requirement for A+ replacement blood ahead of scheduled cardiac bypass surgery.",
        status: "Pending",
        createdAt: "2026-11-05T10:00:00Z"
      }
    ];

    const seedUsers = [
      {
        id: "USR-ADMIN-01",
        name: "LifeLink Chief Administrator",
        email: "admin@lifelink.org",
        passwordHash: "Admin@1234",
        role: "admin",
        createdAt: "2026-01-01T00:00:00Z"
      },
      {
        id: "USR-DONOR-01",
        name: "Priya Sharma",
        email: "priya.sharma@example.com",
        passwordHash: "Donor@1234",
        role: "donor",
        donorId: "LL-DNR-1002",
        createdAt: "2026-02-14T11:30:00Z"
      },
      {
        id: "USR-DONOR-02",
        name: "Rahul Verma",
        email: "rahul.verma@example.com",
        passwordHash: "Donor@1234",
        role: "donor",
        donorId: "LL-DNR-1001",
        createdAt: "2026-01-10T10:00:00Z"
      }
    ];

    localStorage.setItem(this.storageKeys.DONORS, JSON.stringify(seedDonors));
    localStorage.setItem(this.storageKeys.REQUESTS, JSON.stringify(seedBloodRequests));
    localStorage.setItem(this.storageKeys.CONTACTS, JSON.stringify(seedContactRequests));
    localStorage.setItem(this.storageKeys.USERS, JSON.stringify(seedUsers));
  }

  // ==========================================
  // DONOR MANAGEMENT METHODS
  // ==========================================
  getDonors(filters = {}) {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    
    return donors.filter(donor => {
      // Must have consented to public display if searching
      if (filters.onlyDiscoverable && !donor.consentPublicSearch) return false;
      
      if (filters.bloodGroup && filters.bloodGroup !== "ALL") {
        if (donor.bloodGroup !== filters.bloodGroup) return false;
      }
      if (filters.state && filters.state !== "ALL") {
        if (donor.state.toLowerCase() !== filters.state.toLowerCase()) return false;
      }
      if (filters.city && filters.city.trim() !== "") {
        if (!donor.city.toLowerCase().includes(filters.city.toLowerCase().trim())) return false;
      }
      if (filters.pinCode && filters.pinCode.trim() !== "") {
        if (!donor.pinCode.includes(filters.pinCode.trim())) return false;
      }
      if (filters.availability && filters.availability !== "ALL") {
        if (donor.status !== filters.availability) return false;
      }
      return true;
    });
  }

  getDonorById(id) {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    return donors.find(d => d.id === id) || null;
  }

  createDonor(donorData) {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    
    // Check if email already registered
    if (donors.some(d => d.email.toLowerCase() === donorData.email.toLowerCase())) {
      throw new Error("A donor profile with this email address already exists.");
    }

    const uniqueId = "LL-DNR-" + Math.floor(1000 + Math.random() * 9000);
    const newDonor = {
      id: uniqueId,
      fullName: donorData.fullName.trim(),
      age: parseInt(donorData.age, 10),
      gender: donorData.gender || "Prefer not to say",
      bloodGroup: donorData.bloodGroup,
      state: donorData.state,
      city: donorData.city.trim(),
      pinCode: donorData.pinCode.trim(),
      contactNumber: donorData.contactNumber.trim(),
      email: donorData.email.toLowerCase().trim(),
      lastDonationDate: donorData.lastDonationDate || "",
      status: donorData.status || "Available",
      consentStore: !!donorData.consentStore,
      consentPublicSearch: !!donorData.consentPublicSearch,
      totalDonations: 0,
      createdAt: new Date().toISOString()
    };

    donors.unshift(newDonor);
    localStorage.setItem(this.storageKeys.DONORS, JSON.stringify(donors));

    // Also register user account for login
    if (donorData.password) {
      this.registerUserAccount({
        name: newDonor.fullName,
        email: newDonor.email,
        password: donorData.password,
        role: "donor",
        donorId: newDonor.id
      });
    }

    return newDonor;
  }

  updateDonor(id, updates) {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    const index = donors.findIndex(d => d.id === id);
    if (index === -1) throw new Error("Donor not found");

    donors[index] = { ...donors[index], ...updates, updatedAt: new Date().toISOString() };
    localStorage.setItem(this.storageKeys.DONORS, JSON.stringify(donors));
    return donors[index];
  }

  deleteDonor(id) {
    let donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    const initialLen = donors.length;
    donors = donors.filter(d => d.id !== id);
    if (donors.length === initialLen) throw new Error("Donor not found");

    localStorage.setItem(this.storageKeys.DONORS, JSON.stringify(donors));

    // Also delete linked user and contact requests (GDPR Right to be Forgotten)
    let users = JSON.parse(localStorage.getItem(this.storageKeys.USERS) || "[]");
    users = users.filter(u => u.donorId !== id);
    localStorage.setItem(this.storageKeys.USERS, JSON.stringify(users));

    let contacts = JSON.parse(localStorage.getItem(this.storageKeys.CONTACTS) || "[]");
    contacts = contacts.filter(c => c.donorId !== id);
    localStorage.setItem(this.storageKeys.CONTACTS, JSON.stringify(contacts));

    return true;
  }

  toggleDonorAvailability(id) {
    const donor = this.getDonorById(id);
    if (!donor) throw new Error("Donor not found");
    const nextStatus = donor.status === "Available" ? "Cooldown" : "Available";
    return this.updateDonor(id, { status: nextStatus });
  }

  logDonation(id, donationDate = null) {
    const donor = this.getDonorById(id);
    if (!donor) throw new Error("Donor not found");
    const dateStr = donationDate || new Date().toISOString().split("T")[0];
    return this.updateDonor(id, {
      lastDonationDate: dateStr,
      status: "Cooldown",
      totalDonations: (donor.totalDonations || 0) + 1
    });
  }

  // ==========================================
  // BLOOD REQUEST METHODS
  // ==========================================
  getBloodRequests(filters = {}) {
    const requests = JSON.parse(localStorage.getItem(this.storageKeys.REQUESTS) || "[]");

    return requests.filter(req => {
      if (filters.status && filters.status !== "ALL") {
        if (req.status !== filters.status) return false;
      }
      if (filters.urgency && filters.urgency !== "ALL") {
        if (req.urgency !== filters.urgency) return false;
      }
      if (filters.bloodGroup && filters.bloodGroup !== "ALL") {
        if (req.bloodGroup !== filters.bloodGroup) return false;
      }
      if (filters.city && filters.city.trim() !== "") {
        if (!req.hospitalCity.toLowerCase().includes(filters.city.toLowerCase().trim())) return false;
      }
      return true;
    });
  }

  getBloodRequestById(id) {
    const requests = JSON.parse(localStorage.getItem(this.storageKeys.REQUESTS) || "[]");
    return requests.find(r => r.id === id) || null;
  }

  createBloodRequest(data) {
    const requests = JSON.parse(localStorage.getItem(this.storageKeys.REQUESTS) || "[]");
    const uniqueId = "LL-REQ-" + Math.floor(100000 + Math.random() * 900000);

    const newRequest = {
      id: uniqueId,
      requesterName: data.requesterName.trim(),
      patientName: (data.patientName || data.requesterName).trim(),
      bloodGroup: data.bloodGroup,
      hospitalName: data.hospitalName.trim(),
      hospitalCity: data.hospitalCity.trim(),
      state: data.state,
      pinCode: data.pinCode.trim(),
      unitsRequired: parseInt(data.unitsRequired, 10) || 1,
      requiredDate: data.requiredDate,
      urgency: data.urgency || "Routine",
      contactNumber: data.contactNumber.trim(),
      email: data.email.toLowerCase().trim(),
      notes: data.notes ? data.notes.trim() : "",
      status: "Pending",
      createdAt: new Date().toISOString()
    };

    requests.unshift(newRequest);
    localStorage.setItem(this.storageKeys.REQUESTS, JSON.stringify(requests));
    return newRequest;
  }

  updateBloodRequestStatus(id, newStatus) {
    const requests = JSON.parse(localStorage.getItem(this.storageKeys.REQUESTS) || "[]");
    const index = requests.findIndex(r => r.id === id);
    if (index === -1) throw new Error("Request not found");

    requests[index].status = newStatus;
    requests[index].updatedAt = new Date().toISOString();
    localStorage.setItem(this.storageKeys.REQUESTS, JSON.stringify(requests));
    return requests[index];
  }

  // ==========================================
  // SAFE CONTACT RELAY METHODS
  // ==========================================
  getContactRequests(donorId = null) {
    const contacts = JSON.parse(localStorage.getItem(this.storageKeys.CONTACTS) || "[]");
    if (donorId) {
      return contacts.filter(c => c.donorId === donorId);
    }
    return contacts;
  }

  createContactRequest(data) {
    const contacts = JSON.parse(localStorage.getItem(this.storageKeys.CONTACTS) || "[]");
    const uniqueId = "LL-CON-" + Math.floor(1000 + Math.random() * 9000);

    const newContact = {
      id: uniqueId,
      donorId: data.donorId,
      donorName: data.donorName,
      requesterName: data.requesterName.trim(),
      patientName: (data.patientName || data.requesterName).trim(),
      hospitalName: data.hospitalName.trim(),
      urgency: data.urgency || "Urgent",
      requesterContact: data.requesterContact.trim(),
      message: data.message ? data.message.trim() : "Emergency blood donation request.",
      status: "Pending",
      createdAt: new Date().toISOString()
    };

    contacts.unshift(newContact);
    localStorage.setItem(this.storageKeys.CONTACTS, JSON.stringify(contacts));
    return newContact;
  }

  updateContactRequestStatus(id, newStatus) {
    const contacts = JSON.parse(localStorage.getItem(this.storageKeys.CONTACTS) || "[]");
    const index = contacts.findIndex(c => c.id === id);
    if (index === -1) throw new Error("Contact request not found");

    contacts[index].status = newStatus;
    localStorage.setItem(this.storageKeys.CONTACTS, JSON.stringify(contacts));
    return contacts[index];
  }

  // ==========================================
  // USER AUTHENTICATION ACCOUNTS
  // ==========================================
  registerUserAccount(accountData) {
    const users = JSON.parse(localStorage.getItem(this.storageKeys.USERS) || "[]");
    if (users.some(u => u.email.toLowerCase() === accountData.email.toLowerCase())) {
      throw new Error("Account with this email already exists");
    }

    const newUser = {
      id: "USR-" + Math.random().toString(36).substring(2, 9).toUpperCase(),
      name: accountData.name,
      email: accountData.email.toLowerCase(),
      passwordHash: accountData.password, // In full production, salt/hash on server
      role: accountData.role || "donor",
      donorId: accountData.donorId || null,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem(this.storageKeys.USERS, JSON.stringify(users));
    return newUser;
  }

  findUserByCredentials(email, password) {
    const users = JSON.parse(localStorage.getItem(this.storageKeys.USERS) || "[]");
    return users.find(u => u.email.toLowerCase() === email.toLowerCase().trim() && u.passwordHash === password) || null;
  }

  // ==========================================
  // REAL IMPACT STATISTICS CALCULATION
  // ==========================================
  getImpactStats() {
    const donors = JSON.parse(localStorage.getItem(this.storageKeys.DONORS) || "[]");
    const requests = JSON.parse(localStorage.getItem(this.storageKeys.REQUESTS) || "[]");

    const activeDonors = donors.filter(d => d.status === "Available").length;
    const fulfilledRequests = requests.filter(r => r.status === "Fulfilled").length;
    const pendingRequests = requests.filter(r => r.status === "Pending" || r.status === "In Progress").length;

    // Distinct cities
    const citySet = new Set();
    donors.forEach(d => { if (d.city) citySet.add(d.city.toLowerCase().trim()); });
    requests.forEach(r => { if (r.hospitalCity) citySet.add(r.hospitalCity.toLowerCase().trim()); });

    return {
      totalDonors: donors.length,
      activeDonors: activeDonors,
      totalRequests: requests.length,
      fulfilledRequests: fulfilledRequests,
      pendingRequests: pendingRequests,
      citiesCovered: citySet.size
    };
  }

  /**
   * Reset database back to default seed state (For viva demonstration testing)
   */
  resetToDefaultData() {
    localStorage.removeItem(this.storageKeys.DONORS);
    localStorage.removeItem(this.storageKeys.REQUESTS);
    localStorage.removeItem(this.storageKeys.CONTACTS);
    localStorage.removeItem(this.storageKeys.USERS);
    this.seedInitialData();
    return true;
  }
}

// Global DB Singleton instance
window.LifeLinkDB = new LifeLinkDatabase();
