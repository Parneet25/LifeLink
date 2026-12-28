/**
 * LIFELINK — MAIN APPLICATION CONTROLLER
 * BTech CSE326 Academic Capstone Project
 * Coordinates routing, form validations, search & filters,
 * dashboards, modal management, analytics charts, and toast alerts.
 */

class LifeLinkApplication {
  constructor() {
    this.currentView = "home";
    this.chartInstances = {};
    this.donorListViewMode = "list"; // 'list' or 'map'
    this.activeFilter = {
      bloodGroup: "ALL",
      state: "ALL",
      city: "",
      pinCode: "",
      availability: "ALL",
      includeCompatible: false
    };

    this.init();
  }

  init() {
    // Set up router based on window hash or default
    window.addEventListener("hashchange", () => this.handleRouting());
    this.handleRouting();

    // Setup UI components
    this.setupNavigation();
    this.setupImpactCounters();
    this.setupBloodGroupCards();
    this.setupSearchAndFilters();
    this.setupDonorRegistrationForm();
    this.setupBloodRequestForm();
    this.setupModals();
    this.setupStateAndCityDropdowns();
    this.handleAuthChange(window.LifeLinkAuth.getCurrentUser());

    // Render Blood Compatibility Matrix
    if (window.BloodCompatibility) {
      window.BloodCompatibility.renderMatrixTable("compat-matrix-table-div");
    }
  }

  // ==========================================
  // ROUTING & PAGE NAVIGATION
  // ==========================================
  handleRouting() {
    const hash = window.location.hash.replace("#", "") || "home";
    const validViews = ["home", "find-donors", "register", "request-blood", "about", "admin-dashboard", "donor-dashboard", "track-request"];
    const targetView = validViews.includes(hash) ? hash : "home";

    // Route Protection for Admin Dashboard
    if (targetView === "admin-dashboard" && !window.LifeLinkAuth.isAdmin()) {
      this.showToast("Access Restricted", "Please login with an Administrator account to view the Admin Dashboard.", "error");
      this.openModal("login-modal");
      window.location.hash = "#home";
      return;
    }

    // Route Protection for Donor Dashboard
    if (targetView === "donor-dashboard" && !window.LifeLinkAuth.isDonor() && !window.LifeLinkAuth.isAdmin()) {
      this.showToast("Sign In Required", "Please sign in to access your personal Donor Dashboard.", "info");
      this.openModal("login-modal");
      window.location.hash = "#home";
      return;
    }

    this.switchPage(targetView);
  }

  switchPage(viewName) {
    this.currentView = viewName;

    // Toggle view sections
    document.querySelectorAll(".page-view").forEach(section => {
      section.style.display = "none";
    });

    const activeSection = document.getElementById(`view-${viewName}`);
    if (activeSection) {
      activeSection.style.display = "block";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Update active state in nav links
    document.querySelectorAll(".nav-link").forEach(link => {
      link.classList.remove("active");
      if (link.getAttribute("href") === `#${viewName}`) {
        link.classList.add("active");
      }
    });

    // Close mobile drawer if open
    this.closeMobileDrawer();

    // View-specific initializers
    if (viewName === "home") {
      this.setupImpactCounters();
      window.LifeLinkMap.init("home-donor-map-div");
      window.LifeLinkMap.refresh();
    } else if (viewName === "find-donors") {
      this.renderDonorResults();
      if (this.donorListViewMode === "map") {
        window.LifeLinkMap.refresh();
      }
    } else if (viewName === "admin-dashboard") {
      this.renderAdminDashboard();
    } else if (viewName === "donor-dashboard") {
      this.renderDonorDashboard();
    }
  }

  setupNavigation() {
    // Mobile Drawer Toggle
    const toggleBtn = document.getElementById("nav-toggle-btn");
    const drawer = document.getElementById("mobile-menu-drawer");
    const closeBtn = document.getElementById("mobile-drawer-close");

    if (toggleBtn && drawer) {
      toggleBtn.addEventListener("click", () => drawer.classList.add("open"));
    }
    if (closeBtn && drawer) {
      closeBtn.addEventListener("click", () => drawer.classList.remove("open"));
    }
  }

  closeMobileDrawer() {
    const drawer = document.getElementById("mobile-menu-drawer");
    if (drawer) drawer.classList.remove("open");
  }

  // ==========================================
  // IMPACT STATISTICS (CALCULATED LIVE)
  // ==========================================
  setupImpactCounters() {
    const stats = window.LifeLinkDB.getImpactStats();

    this.animateCounter("stat-total-donors", stats.totalDonors);
    this.animateCounter("stat-active-donors", stats.activeDonors);
    this.animateCounter("stat-total-requests", stats.totalRequests);
    this.animateCounter("stat-fulfilled-requests", stats.fulfilledRequests);
    this.animateCounter("stat-cities-count", stats.citiesCovered);
  }

  animateCounter(elementId, targetNumber) {
    const el = document.getElementById(elementId);
    if (!el) return;

    let current = 0;
    const duration = 800; // ms
    const stepTime = 30;
    const steps = duration / stepTime;
    const increment = Math.ceil(targetNumber / steps) || 1;

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetNumber) {
        current = targetNumber;
        clearInterval(timer);
      }
      el.textContent = current.toLocaleString("en-IN");
    }, stepTime);
  }

  // ==========================================
  // BLOOD GROUPS & COMPATIBILITY
  // ==========================================
  setupBloodGroupCards() {
    const container = document.getElementById("blood-groups-grid-container");
    if (!container) return;

    const groups = LIFELINK_CONFIG.BLOOD_GROUPS;
    container.innerHTML = groups.map(g => {
      const info = window.BloodCompatibility.getGroupInfo(g);
      return `
        <div class="blood-card" onclick="window.LifeLinkApp.selectBloodGroup('${g}')" id="bg-card-${g.replace('+', 'pos').replace('-', 'neg')}">
          <div class="blood-badge-circle">${g}</div>
          <div class="blood-type-name">${info.name}</div>
          <div class="blood-prevalence"><i class="fa-solid fa-chart-pie"></i> ${info.prevalenceIndia} in India</div>
          <div class="blood-details-box">
            <div><strong>Antigens:</strong> ${info.antigens}</div>
            <div><strong>Can Donate:</strong> ${info.canDonateTo.join(', ')}</div>
            <div><strong>Can Receive:</strong> ${info.canReceiveFrom.join(', ')}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  selectBloodGroup(group) {
    document.querySelectorAll(".blood-card").forEach(c => c.classList.remove("active"));
    const card = document.getElementById(`bg-card-${group.replace('+', 'pos').replace('-', 'neg')}`);
    if (card) card.classList.add("active");

    // Update Compatibility Matrix highlight
    window.BloodCompatibility.renderMatrixTable("compat-matrix-table-div", group);

    // Update details callout
    const info = window.BloodCompatibility.getGroupInfo(group);
    const box = document.getElementById("selected-blood-group-details");
    if (box && info) {
      box.innerHTML = `
        <div style="background: #FFF; border: 1px solid var(--blush-border); border-radius: var(--radius-lg); padding: 1.5rem; margin-top: 1.5rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
            <h4 style="margin: 0; color: #3D0B1D; font-size: 1.25rem;">${info.name} (${info.type}) — Clinical Profile</h4>
            <span class="section-badge" style="margin: 0;">${info.badge}</span>
          </div>
          <p style="margin-bottom: 1rem; color: #777078;">${info.description}</p>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; font-size: 0.9rem;">
            <div style="background: #EAF5F0; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #B7E2CE;">
              <strong style="color: #287A55;"><i class="fa-solid fa-arrow-up-from-bracket"></i> Can Donate Red Blood Cells To:</strong>
              <div style="margin-top: 0.35rem; font-weight: 600; color: #1E3A8A;">${info.canDonateTo.join(' • ')}</div>
            </div>
            <div style="background: #EFF6FF; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #BFDBFE;">
              <strong style="color: #1D4ED8;"><i class="fa-solid fa-arrow-down-to-bracket"></i> Can Receive Red Blood Cells From:</strong>
              <div style="margin-top: 0.35rem; font-weight: 600; color: #1E3A8A;">${info.canReceiveFrom.join(' • ')}</div>
            </div>
          </div>
        </div>
      `;
    }
  }

  // ==========================================
  // FIND DONORS & SAFE CONTACT RELAY
  // ==========================================
  setupSearchAndFilters() {
    const bgFilter = document.getElementById("filter-blood-group");
    const stateFilter = document.getElementById("filter-state");
    const cityInput = document.getElementById("filter-city");
    const pinInput = document.getElementById("filter-pin");
    const availFilter = document.getElementById("filter-availability");
    const compatCheck = document.getElementById("filter-compatible-check");

    const onFilterChange = () => {
      this.activeFilter.bloodGroup = bgFilter ? bgFilter.value : "ALL";
      this.activeFilter.state = stateFilter ? stateFilter.value : "ALL";
      this.activeFilter.city = cityInput ? cityInput.value : "";
      this.activeFilter.pinCode = pinInput ? pinInput.value : "";
      this.activeFilter.availability = availFilter ? availFilter.value : "ALL";
      this.activeFilter.includeCompatible = compatCheck ? compatCheck.checked : false;

      this.renderDonorResults();
    };

    if (bgFilter) bgFilter.addEventListener("change", onFilterChange);
    if (stateFilter) stateFilter.addEventListener("change", onFilterChange);
    if (cityInput) cityInput.addEventListener("input", onFilterChange);
    if (pinInput) pinInput.addEventListener("input", onFilterChange);
    if (availFilter) availFilter.addEventListener("change", onFilterChange);
    if (compatCheck) compatCheck.addEventListener("change", onFilterChange);
  }

  switchDonorView(mode) {
    this.donorListViewMode = mode;
    const listBtn = document.getElementById("btn-view-list");
    const mapBtn = document.getElementById("btn-view-map");
    const listContainer = document.getElementById("donors-list-container");
    const mapContainer = document.getElementById("donors-map-container");

    if (mode === "list") {
      listBtn.classList.add("active");
      mapBtn.classList.remove("active");
      listContainer.style.display = "grid";
      mapContainer.style.display = "none";
    } else {
      mapBtn.classList.add("active");
      listBtn.classList.remove("active");
      listContainer.style.display = "none";
      mapContainer.style.display = "block";
      window.LifeLinkMap.init("donor-map-div");
      window.LifeLinkMap.refresh();
    }
  }

  filterByCity(cityName) {
    const cityInput = document.getElementById("filter-city");
    if (cityInput) {
      cityInput.value = cityName;
    }
    this.activeFilter.city = cityName;
    this.switchDonorView("list");
    this.renderDonorResults();
  }

  searchMapCity() {
    const input = document.getElementById("map-search-city-input");
    const city = input ? input.value.trim() : "";
    if (!city) {
      this.showToast("City Name Required", "Please enter a city name to locate on the map.", "info");
      return;
    }

    const coords = window.LifeLinkMap.getCoordinatesForCity(city);
    if (coords && window.LifeLinkMap.mapInstance) {
      if (window.LifeLinkMap.isLeafletActive) {
        window.LifeLinkMap.mapInstance.setView([coords.lat, coords.lng], 11, { animate: true });
        this.showToast("Map Panned", `Centered map on ${city}.`, "info");
      }
    } else {
      this.showToast("Location Not Found", `Could not find coordinates for "${city}". Try another major Indian city.`, "warning");
    }
  }

  renderDonorResults() {
    const container = document.getElementById("donors-list-container");
    const countBadge = document.getElementById("donors-found-count");
    if (!container) return;

    // Filter discoverable donors
    let donors = window.LifeLinkDB.getDonors({
      onlyDiscoverable: true,
      state: this.activeFilter.state,
      city: this.activeFilter.city,
      pinCode: this.activeFilter.pinCode,
      availability: this.activeFilter.availability
    });

    // Handle blood group & compatibility
    if (this.activeFilter.bloodGroup !== "ALL") {
      if (this.activeFilter.includeCompatible) {
        const compatibleDonors = window.BloodCompatibility.getCompatibleDonors(this.activeFilter.bloodGroup);
        donors = donors.filter(d => compatibleDonors.includes(d.bloodGroup));
      } else {
        donors = donors.filter(d => d.bloodGroup === this.activeFilter.bloodGroup);
      }
    }

    if (countBadge) {
      countBadge.textContent = `${donors.length} Verified Donors Available`;
    }

    if (donors.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 2rem; background: #FFF; border-radius: var(--radius-xl); border: 1px dashed var(--blush-border);">
          <i class="fa-solid fa-user-slash" style="font-size: 3rem; color: #D8B7BF; margin-bottom: 1.25rem;"></i>
          <h3 style="font-size: 1.35rem; color: #3D0B1D; margin-bottom: 0.5rem;">No Volunteer Donors Match Your Current Filter</h3>
          <p style="max-width: 480px; margin: 0 auto 1.75rem auto; color: #777078;">
            Try broadening your blood group filter or exploring nearby cities. In critical cases, you can post a priority blood request.
          </p>
          <div style="display: flex; justify-content: center; gap: 1rem;">
            <button class="btn btn-secondary" onclick="window.LifeLinkApp.resetFilters()">
              <i class="fa-solid fa-rotate-left"></i> Reset Filters
            </button>
            <a href="#request-blood" class="btn btn-emergency">
              <i class="fa-solid fa-hand-holding-droplet"></i> Post Emergency Appeal
            </a>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = donors.map(donor => {
      // Privacy-safe masked display name (e.g. "Rahul V." or "Priya S.")
      const nameParts = donor.fullName.split(" ");
      const displayName = nameParts.length > 1 ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0]}.` : donor.fullName;
      
      const isAvailable = donor.status === "Available";
      const statusClass = isAvailable ? "status-available" : "status-cooldown";
      const statusText = isAvailable ? "Available to Donate" : "Cooldown Period";
      const lastDonationDisplay = donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "First-time Donor";

      return `
        <div class="donor-card">
          <div class="donor-card-header">
            <div class="donor-blood-pill">${donor.bloodGroup}</div>
            <span class="donor-status-pill ${statusClass}">
              <i class="fa-solid ${isAvailable ? 'fa-circle-check' : 'fa-clock'}"></i>
              ${statusText}
            </span>
          </div>

          <h3 class="donor-name">${displayName}</h3>
          <div class="donor-location">
            <i class="fa-solid fa-location-dot" style="color: var(--wine-primary);"></i>
            ${donor.city}, ${donor.state}
          </div>

          <div class="donor-meta-row">
            <div class="meta-item">
              <span class="meta-label">Total Donations</span>
              <span class="meta-val">${donor.totalDonations || 0} times</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Last Given</span>
              <span class="meta-val">${lastDonationDisplay}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Privacy Shield</span>
              <span class="meta-val" style="color: var(--success);"><i class="fa-solid fa-shield"></i> Masked</span>
            </div>
          </div>

          <button class="btn btn-primary btn-contact-relay" 
                  onclick="window.LifeLinkApp.openContactModal('${donor.id}', '${displayName}', '${donor.bloodGroup}', '${donor.city}')">
            <i class="fa-solid fa-paper-plane"></i> Send Blood Request
          </button>
        </div>
      `;
    }).join('');
  }

  resetFilters() {
    const bgFilter = document.getElementById("filter-blood-group");
    const stateFilter = document.getElementById("filter-state");
    const cityInput = document.getElementById("filter-city");
    const pinInput = document.getElementById("filter-pin");
    const availFilter = document.getElementById("filter-availability");
    const compatCheck = document.getElementById("filter-compatible-check");

    if (bgFilter) bgFilter.value = "ALL";
    if (stateFilter) stateFilter.value = "ALL";
    if (cityInput) cityInput.value = "";
    if (pinInput) pinInput.value = "";
    if (availFilter) availFilter.value = "ALL";
    if (compatCheck) compatCheck.checked = false;

    this.activeFilter = {
      bloodGroup: "ALL",
      state: "ALL",
      city: "",
      pinCode: "",
      availability: "ALL",
      includeCompatible: false
    };

    this.renderDonorResults();
  }

  // Safe Contact Request Modal
  openContactModal(donorId, displayName, bloodGroup, city) {
    document.getElementById("contact-donor-id").value = donorId;
    document.getElementById("contact-donor-name").value = displayName;
    document.getElementById("contact-target-summary").innerHTML = `
      <div style="background: #F8EDEF; border: 1px solid var(--blush-border); padding: 0.85rem 1rem; border-radius: 8px; margin-bottom: 1.25rem;">
        <strong style="color: #64152F;"><i class="fa-solid fa-lock"></i> Privacy-Protected Relay:</strong>
        <p style="margin: 0.25rem 0 0 0; font-size: 0.825rem; color: #777078;">
          You are initiating contact with <strong>${displayName}</strong> (${bloodGroup} Donor in ${city}). 
          Your request will be delivered to the donor's personal dashboard without exposing their private telephone number or address.
        </p>
      </div>
    `;

    this.openModal("contact-relay-modal");
  }

  submitContactRequest(event) {
    event.preventDefault();
    const donorId = document.getElementById("contact-donor-id").value;
    const donorName = document.getElementById("contact-donor-name").value;
    const requesterName = document.getElementById("contact-req-name").value;
    const patientName = document.getElementById("contact-patient-name").value;
    const hospitalName = document.getElementById("contact-hospital-name").value;
    const requesterContact = document.getElementById("contact-phone").value;
    const urgency = document.getElementById("contact-urgency").value;
    const message = document.getElementById("contact-notes").value;

    // Validate Indian phone number
    if (!/^[6-9]\d{9}$/.test(requesterContact.trim())) {
      this.showToast("Invalid Contact Number", "Please provide a valid 10-digit Indian mobile number.", "error");
      return;
    }

    try {
      const contactRecord = window.LifeLinkDB.createContactRequest({
        donorId,
        donorName,
        requesterName,
        patientName,
        hospitalName,
        requesterContact,
        urgency,
        message
      });

      this.closeModal("contact-relay-modal");
      document.getElementById("contact-relay-form").reset();
      this.showToast("Request Dispatched!", `Emergency alert sent to donor with tracking ID ${contactRecord.id}`, "success");
    } catch (err) {
      this.showToast("Submission Error", err.message, "error");
    }
  }

  // ==========================================
  // DONOR REGISTRATION
  // ==========================================
  setupDonorRegistrationForm() {
    const form = document.getElementById("donor-registration-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleDonorRegistration();
    });
  }

  handleDonorRegistration() {
    const signedInUser = window.LifeLinkAuth.getCurrentUser();
    if (window.LifeLinkFirebase.isCloudActive && !signedInUser) {
      this.showToast("Sign-In Required", "Sign in with Google before registering a donor profile.", "info");
      this.openModal("login-modal");
      return;
    }

    const fullName = document.getElementById("reg-name").value.trim();
    const age = parseInt(document.getElementById("reg-age").value, 10);
    const gender = document.getElementById("reg-gender").value;
    const bloodGroup = document.getElementById("reg-blood-group").value;
    const state = document.getElementById("reg-state").value;
    const city = document.getElementById("reg-city").value.trim();
    const pinCode = document.getElementById("reg-pincode").value.trim();
    const contactNumber = document.getElementById("reg-phone").value.trim();
    const email = signedInUser ? signedInUser.email : document.getElementById("reg-email").value.trim();
    const lastDonationDate = document.getElementById("reg-last-date").value;
    const consentStore = document.getElementById("reg-consent-store").checked;
    const consentPublic = document.getElementById("reg-consent-public").checked;

    // Field validations
    if (!fullName || fullName.length < 3) {
      this.showToast("Validation Error", "Please provide your full legal name.", "error");
      return;
    }
    if (isNaN(age) || age < 18 || age > 65) {
      this.showToast("Age Ineligible", "Donors must be between 18 and 65 years of age according to Indian National Blood Transfusion Council (NBTC) guidelines.", "error");
      return;
    }
    if (!bloodGroup) {
      this.showToast("Blood Group Required", "Please select your blood group.", "error");
      return;
    }
    if (!state || !city) {
      this.showToast("Location Required", "Please provide both your state and city.", "error");
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pinCode)) {
      this.showToast("Invalid PIN Code", "Please enter a 6-digit Indian Postal PIN code starting with a non-zero digit.", "error");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(contactNumber)) {
      this.showToast("Invalid Mobile Number", "Please enter a valid 10-digit Indian mobile number (e.g., 9820123456).", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showToast("Invalid Email", "Please enter a valid email address.", "error");
      return;
    }
    if (!consentStore) {
      this.showToast("Consent Required", "You must consent to storing your registration details to connect with patients.", "error");
      return;
    }

    try {
      const newDonor = window.LifeLinkDB.createDonor({
        fullName,
        age,
        gender,
        bloodGroup,
        state,
        city,
        pinCode,
        contactNumber,
        email,
        lastDonationDate,
        status: "Available",
        consentStore,
        consentPublicSearch: consentPublic
      });

      // Show Success Modal
      document.getElementById("registered-donor-id-display").textContent = newDonor.id;
      document.getElementById("registered-donor-name-display").textContent = newDonor.fullName;
      document.getElementById("registered-donor-bg-display").textContent = newDonor.bloodGroup;
      
      this.openModal("reg-success-modal");
      document.getElementById("donor-registration-form").reset();
      if (signedInUser) {
        document.getElementById("reg-email").value = signedInUser.email;
      }
      this.setupImpactCounters();
    } catch (err) {
      this.showToast("Registration Failed", err.message, "error");
    }
  }

  // ==========================================
  // REQUEST BLOOD SUBMISSION & TRACKING
  // ==========================================
  setupBloodRequestForm() {
    const form = document.getElementById("blood-request-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleBloodRequestSubmission();
    });
  }

  handleBloodRequestSubmission() {
    const requesterName = document.getElementById("req-name").value.trim();
    const patientName = document.getElementById("req-patient-name").value.trim();
    const bloodGroup = document.getElementById("req-blood-group").value;
    const hospitalName = document.getElementById("req-hospital").value.trim();
    const hospitalCity = document.getElementById("req-city").value.trim();
    const state = document.getElementById("req-state").value;
    const pinCode = document.getElementById("req-pincode").value.trim();
    const unitsRequired = parseInt(document.getElementById("req-units").value, 10);
    const requiredDate = document.getElementById("req-date").value;
    const urgency = document.getElementById("req-urgency").value;
    const contactNumber = document.getElementById("req-phone").value.trim();
    const email = document.getElementById("req-email").value.trim();
    const notes = document.getElementById("req-notes").value.trim();
    const consent = document.getElementById("req-consent").checked;

    if (!requesterName || !hospitalName || !hospitalCity || !bloodGroup) {
      this.showToast("Missing Fields", "Please complete all mandatory blood request fields.", "error");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(contactNumber)) {
      this.showToast("Invalid Phone", "Please provide a valid 10-digit Indian contact phone number.", "error");
      return;
    }
    if (!consent) {
      this.showToast("Consent Required", "You must consent to request transmission to process the appeal.", "error");
      return;
    }

    try {
      const newRequest = window.LifeLinkDB.createBloodRequest({
        requesterName,
        patientName: patientName || requesterName,
        bloodGroup,
        hospitalName,
        hospitalCity,
        state,
        pinCode,
        unitsRequired,
        requiredDate,
        urgency,
        contactNumber,
        email,
        notes
      });

      // Show Confirmation Modal
      document.getElementById("confirmed-request-id-display").textContent = newRequest.id;
      document.getElementById("confirmed-hospital-display").textContent = `${newRequest.hospitalName}, ${newRequest.hospitalCity}`;
      document.getElementById("confirmed-bg-display").textContent = `${newRequest.bloodGroup} (${newRequest.unitsRequired} Units)`;
      
      this.openModal("request-success-modal");
      document.getElementById("blood-request-form").reset();
      this.setupImpactCounters();
    } catch (err) {
      this.showToast("Request Error", err.message, "error");
    }
  }

  trackRequestById(reqId) {
    const id = reqId || document.getElementById("track-request-input").value.trim();
    if (!id) {
      this.showToast("Input Required", "Please enter a valid Request Tracking ID (e.g., LL-REQ-7101).", "error");
      return;
    }

    const request = window.LifeLinkDB.getBloodRequestById(id);
    const resultBox = document.getElementById("track-request-results");

    if (!request) {
      resultBox.innerHTML = `
        <div style="background: #FDF0F1; border: 1px solid #F5C6CB; padding: 1.5rem; border-radius: var(--radius-md); text-align: center;">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; color: #C82333; margin-bottom: 0.5rem;"></i>
          <h4 style="color: #3D0B1D; margin: 0;">Request ID Not Found</h4>
          <p style="color: #777078; font-size: 0.875rem; margin-top: 0.25rem;">
            Please check the spelling of your ID (e.g. LL-REQ-7101) or contact the hospital administration.
          </p>
        </div>
      `;
      return;
    }

    const urgencyColor = request.urgency === "Emergency" ? "#C82333" : request.urgency === "Urgent" ? "#D97706" : "#287A55";
    const statusColor = request.status === "Fulfilled" ? "#287A55" : request.status === "In Progress" ? "#1D4ED8" : "#64152F";

    resultBox.innerHTML = `
      <div style="background: #FFF; border: 1px solid var(--blush-border); border-radius: var(--radius-lg); padding: 1.75rem; box-shadow: var(--shadow-subtle);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--blush-border); padding-bottom: 0.75rem;">
          <div>
            <span style="font-size: 0.75rem; color: #777078; text-transform: uppercase; font-weight: 700;">REQUEST ID</span>
            <h3 style="margin: 0; color: #3D0B1D;">${request.id}</h3>
          </div>
          <span style="background: ${statusColor}15; color: ${statusColor}; border: 1px solid ${statusColor}40; padding: 0.35rem 0.85rem; border-radius: var(--radius-full); font-weight: 700; font-size: 0.85rem;">
            ${request.status}
          </span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; font-size: 0.875rem; margin-bottom: 1.25rem;">
          <div><strong>Patient Name:</strong> ${request.patientName}</div>
          <div><strong>Blood Group:</strong> <span style="color: #64152F; font-weight: 800;">${request.bloodGroup}</span> (${request.unitsRequired} Units)</div>
          <div><strong>Hospital:</strong> ${request.hospitalName}, ${request.hospitalCity}</div>
          <div><strong>Urgency:</strong> <span style="color: ${urgencyColor}; font-weight: 700;">${request.urgency}</span></div>
          <div><strong>Required Date:</strong> ${request.requiredDate}</div>
          <div><strong>Submitted:</strong> ${new Date(request.createdAt).toLocaleDateString("en-IN")}</div>
        </div>

        ${request.notes ? `<div style="background: #F8EDEF; padding: 0.75rem; border-radius: 6px; font-size: 0.825rem; color: #555;"><strong>Clinical Notes:</strong> ${request.notes}</div>` : ''}
      </div>
    `;
  }

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================
  renderAdminDashboard() {
    if (!window.LifeLinkAuth.isAdmin()) return;

    const stats = window.LifeLinkDB.getImpactStats();
    const setSafe = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setSafe("admin-metric-total-donors", stats.totalDonors);
    setSafe("admin-metric-active-donors", stats.activeDonors);
    setSafe("admin-metric-total-requests", stats.totalRequests);
    setSafe("admin-metric-pending-requests", stats.pendingRequests);
    setSafe("admin-metric-fulfilled-requests", stats.fulfilledRequests);
    setSafe("admin-metric-cities", stats.citiesCovered);

    this.renderAdminDonorsTable();
    this.renderAdminRequestsTable();
    this.renderAdminCharts();
  }

  renderAdminDonorsTable() {
    const tableBody = document.getElementById("admin-donors-table-body");
    if (!tableBody) return;

    const searchVal = (document.getElementById("admin-donor-search")?.value || "").toLowerCase();
    const bgFilter = document.getElementById("admin-donor-bg-filter")?.value || "ALL";

    let donors = window.LifeLinkDB.getDonors();
    if (bgFilter !== "ALL") {
      donors = donors.filter(d => d.bloodGroup === bgFilter);
    }
    if (searchVal) {
      donors = donors.filter(d => 
        d.fullName.toLowerCase().includes(searchVal) ||
        d.city.toLowerCase().includes(searchVal) ||
        d.contactNumber.includes(searchVal) ||
        d.id.toLowerCase().includes(searchVal)
      );
    }

    if (donors.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #777;">No donor records found.</td></tr>`;
      return;
    }

    tableBody.innerHTML = donors.map(d => {
      const isAvailable = d.status === "Available";
      return `
        <tr>
          <td><strong>${d.id}</strong></td>
          <td>${d.fullName} (${d.age}y, ${d.gender})</td>
          <td><span style="background: #F8EDEF; color: #64152F; font-weight: 800; padding: 2px 8px; border-radius: 4px;">${d.bloodGroup}</span></td>
          <td>${d.city}, ${d.state}</td>
          <td>${d.contactNumber}</td>
          <td>
            <span class="donor-status-pill ${isAvailable ? 'status-available' : 'status-cooldown'}">
              ${d.status}
            </span>
          </td>
          <td>
            <div style="display: flex; gap: 0.5rem;">
              <button class="btn btn-sm ${isAvailable ? 'btn-secondary' : 'btn-success'}" 
                      onclick="window.LifeLinkApp.adminToggleDonorStatus('${d.id}')" 
                      title="Toggle Active Status">
                <i class="fa-solid ${isAvailable ? 'fa-pause' : 'fa-play'}"></i>
              </button>
              <button class="btn btn-sm btn-outline" 
                      onclick="window.LifeLinkApp.adminDeleteDonor('${d.id}', '${d.fullName}')" 
                      style="color: var(--emergency); border-color: var(--emergency);" 
                      title="Delete Donor (GDPR Compliant)">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  adminToggleDonorStatus(donorId) {
    window.LifeLinkDB.toggleDonorAvailability(donorId);
    this.showToast("Status Updated", `Donor ${donorId} availability has been toggled.`, "info");
    this.renderAdminDonorsTable();
    this.setupImpactCounters();
  }

  adminDeleteDonor(donorId, donorName) {
    if (confirm(`Are you sure you want to permanently remove donor ${donorName} (${donorId})? This action respects the Right to be Forgotten and deletes all personal data.`)) {
      window.LifeLinkDB.deleteDonor(donorId);
      this.showToast("Record Deleted", `Donor profile and data permanently removed.`, "success");
      this.renderAdminDonorsTable();
      this.setupImpactCounters();
    }
  }

  renderAdminRequestsTable() {
    const tableBody = document.getElementById("admin-requests-table-body");
    if (!tableBody) return;

    const requests = window.LifeLinkDB.getBloodRequests();
    if (requests.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #777;">No blood requests recorded yet.</td></tr>`;
      return;
    }

    tableBody.innerHTML = requests.map(r => {
      const urgencyBadge = r.urgency === "Emergency" 
        ? `<span style="background: #FDF0F1; color: #C82333; font-weight: 700; padding: 2px 8px; border-radius: 4px;"><i class="fa-solid fa-triangle-exclamation"></i> Emergency</span>`
        : r.urgency === "Urgent" 
        ? `<span style="background: #FEF3C7; color: #D97706; font-weight: 700; padding: 2px 8px; border-radius: 4px;">Urgent</span>`
        : `<span style="background: #EAF5F0; color: #287A55; font-weight: 700; padding: 2px 8px; border-radius: 4px;">Routine</span>`;

      return `
        <tr>
          <td><strong>${r.id}</strong></td>
          <td>${r.patientName}</td>
          <td><span style="background: #64152F; color: #FFF; font-weight: 800; padding: 2px 8px; border-radius: 4px;">${r.bloodGroup}</span> (${r.unitsRequired} U)</td>
          <td>${r.hospitalName}, ${r.hospitalCity}</td>
          <td>${urgencyBadge}</td>
          <td>
            <select class="form-control" style="padding: 0.35rem 0.5rem; font-size: 0.8rem;" 
                    onchange="window.LifeLinkApp.adminUpdateRequestStatus('${r.id}', this.value)">
              <option value="Pending" ${r.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Fulfilled" ${r.status === 'Fulfilled' ? 'selected' : ''}>Fulfilled</option>
              <option value="Cancelled" ${r.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td>${new Date(r.createdAt).toLocaleDateString("en-IN")}</td>
        </tr>
      `;
    }).join('');
  }

  adminUpdateRequestStatus(requestId, newStatus) {
    window.LifeLinkDB.updateBloodRequestStatus(requestId, newStatus);
    this.showToast("Status Updated", `Request ${requestId} status marked as ${newStatus}.`, "success");
    this.renderAdminDashboard();
    this.setupImpactCounters();
  }

  renderAdminCharts() {
    if (typeof Chart === "undefined") return;

    const donors = window.LifeLinkDB.getDonors();
    const requests = window.LifeLinkDB.getBloodRequests();

    // 1. Donors by Blood Group Chart
    const bgCounts = {};
    LIFELINK_CONFIG.BLOOD_GROUPS.forEach(g => bgCounts[g] = 0);
    donors.forEach(d => { if (bgCounts[d.bloodGroup] !== undefined) bgCounts[d.bloodGroup]++; });

    const ctxBg = document.getElementById("chart-donors-blood-group")?.getContext("2d");
    if (ctxBg) {
      if (this.chartInstances.bg) this.chartInstances.bg.destroy();
      this.chartInstances.bg = new Chart(ctxBg, {
        type: 'bar',
        data: {
          labels: Object.keys(bgCounts),
          datasets: [{
            label: 'Donors Registered',
            data: Object.values(bgCounts),
            backgroundColor: '#64152F',
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }

    // 2. Requests by Status Chart
    const statusCounts = { "Pending": 0, "In Progress": 0, "Fulfilled": 0, "Cancelled": 0 };
    requests.forEach(r => { if (statusCounts[r.status] !== undefined) statusCounts[r.status]++; });

    const ctxStatus = document.getElementById("chart-requests-status")?.getContext("2d");
    if (ctxStatus) {
      if (this.chartInstances.status) this.chartInstances.status.destroy();
      this.chartInstances.status = new Chart(ctxStatus, {
        type: 'doughnut',
        data: {
          labels: Object.keys(statusCounts),
          datasets: [{
            data: Object.values(statusCounts),
            backgroundColor: ['#64152F', '#1D4ED8', '#287A55', '#9E97A0'],
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }

    // 3. Geographic Distribution (Top Cities)
    const cityCounts = {};
    donors.forEach(d => {
      const city = d.city || "Other";
      cityCounts[city] = (cityCounts[city] || 0) + 1;
    });

    const topCities = Object.entries(cityCounts).sort((a,b) => b[1] - a[1]).slice(0, 6);
    const ctxCities = document.getElementById("chart-cities-spread")?.getContext("2d");
    if (ctxCities) {
      if (this.chartInstances.cities) this.chartInstances.cities.destroy();
      this.chartInstances.cities = new Chart(ctxCities, {
        type: 'bar',
        data: {
          labels: topCities.map(c => c[0]),
          datasets: [{
            label: 'Donors',
            data: topCities.map(c => c[1]),
            backgroundColor: '#A63A58',
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }
  }

  // ==========================================
  // DONOR DASHBOARD
  // ==========================================
  renderDonorDashboard() {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user) return;

    const donor = (user.donorId && window.LifeLinkDB.getDonorById(user.donorId))
      || window.LifeLinkDB.getDonors().find(record => record.email.toLowerCase() === user.email.toLowerCase());
    if (!donor) {
      this.showToast("Donor Profile Needed", "Register as a donor before opening your donor dashboard.", "info");
      window.location.hash = "#register";
      return;
    }
    user.donorId = donor.id;

    // Welcome Info
    document.getElementById("donor-dash-greeting").textContent = `Welcome back, ${donor.fullName}!`;
    document.getElementById("donor-dash-id").textContent = donor.id;
    document.getElementById("donor-dash-bg").textContent = donor.bloodGroup;
    document.getElementById("donor-dash-city").textContent = `${donor.city}, ${donor.state}`;
    document.getElementById("donor-dash-total").textContent = `${donor.totalDonations || 0} Donations`;
    
    // Masked phone & email for privacy display
    const maskedPhone = donor.contactNumber ? donor.contactNumber.replace(/(\d{2})\d{4}(\d{4})/, "$1••••$2") : "Not set";
    document.getElementById("donor-dash-phone").textContent = maskedPhone;
    document.getElementById("donor-dash-email").textContent = donor.email;

    // Availability Toggle switch
    const toggleSwitch = document.getElementById("donor-avail-switch");
    const toggleLabel = document.getElementById("donor-avail-label");
    const isAvail = donor.status === "Available";

    if (toggleSwitch) {
      toggleSwitch.checked = isAvail;
      toggleSwitch.onchange = () => {
        window.LifeLinkDB.toggleDonorAvailability(donor.id);
        this.showToast("Availability Changed", `Your donor visibility is now ${toggleSwitch.checked ? 'Active' : 'Paused'}.`, "info");
        this.renderDonorDashboard();
      };
    }
    if (toggleLabel) {
      toggleLabel.textContent = isAvail ? "Active & Discoverable" : "Paused / Cooling Down";
      toggleLabel.style.color = isAvail ? "var(--success)" : "var(--warning)";
    }

    // Cooldown Progress Bar Calculation
    this.calculateCooldown(donor);

    // Incoming Contact Requests Inbox
    this.renderDonorInquiries(donor.id);

    // Matching Hospital Appeals
    this.renderDonorMatchingHospitalAppeals(donor);
  }

  donorApproveRequest(requestId, patientName) {
    window.LifeLinkDB.updateContactRequestStatus(requestId, "Accepted");
    this.showToast("Request Approved!", `You have accepted to coordinate blood donation for ${patientName}. The requester has been notified.`, "success");
    const user = window.LifeLinkAuth.getCurrentUser();
    if (user && user.donorId) {
      this.renderDonorInquiries(user.donorId);
    }
  }

  donorDeclineRequest(requestId) {
    if (confirm("Decline this blood donation appeal? The patient's attendant will be informed to look for other donors.")) {
      window.LifeLinkDB.updateContactRequestStatus(requestId, "Declined");
      this.showToast("Request Declined", "You have declined this request.", "info");
      const user = window.LifeLinkAuth.getCurrentUser();
      if (user && user.donorId) {
        this.renderDonorInquiries(user.donorId);
      }
    }
  }

  donorCompleteDonation(requestId, patientName) {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) return;

    if (confirm(`Did you complete your blood donation at the hospital for ${patientName}? This will log the donation in your record and reset your 90-day cooldown timer.`)) {
      window.LifeLinkDB.updateContactRequestStatus(requestId, "Completed");
      window.LifeLinkDB.logDonation(user.donorId);
      this.showToast("Donation Completed!", "Heroic effort! Your donation history and medical cooldown interval have been updated.", "success");
      this.renderDonorDashboard();
      this.setupImpactCounters();
    }
  }

  donorVolunteerForHospitalRequest(requestId, hospitalName) {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user) return;

    if (confirm(`Volunteer to donate for blood request ${requestId} at ${hospitalName}?`)) {
      window.LifeLinkDB.updateBloodRequestStatus(requestId, "In Progress");
      this.showToast("Volunteered Successfully!", `You have volunteered for request ${requestId} at ${hospitalName}. The hospital ward has been updated.`, "success");
      this.renderDonorDashboard();
      this.setupImpactCounters();
    }
  }

  renderDonorMatchingHospitalAppeals(donor) {
    const container = document.getElementById("donor-hospital-appeals-list");
    if (!container) return;

    const allRequests = window.LifeLinkDB.getBloodRequests({ status: "Pending" });
    const matchingRequests = allRequests.filter(r => {
      return window.BloodCompatibility.canDonate(donor.bloodGroup, r.bloodGroup);
    });

    if (matchingRequests.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 1.5rem; color: #777078; font-size: 0.875rem;">
          <i class="fa-solid fa-clipboard-check" style="color: var(--success); font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
          <p style="margin: 0;">No pending hospital emergency appeals currently require ${donor.bloodGroup} blood.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = matchingRequests.map(r => {
      const urgencyColor = r.urgency === "Emergency" ? "var(--emergency)" : r.urgency === "Urgent" ? "var(--warning)" : "var(--success)";
      return `
        <div style="background: #FFF; border: 1px solid var(--blush-border); border-radius: var(--radius-md); padding: 1.15rem; margin-bottom: 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
              <span style="background: #64152F; color: #FFF; font-weight: 800; font-size: 0.8rem; padding: 2px 7px; border-radius: 4px;">${r.bloodGroup}</span>
              <strong style="color: #3D0B1D;">${r.patientName} (${r.unitsRequired} Units)</strong>
              <span style="color: ${urgencyColor}; font-weight: 700; font-size: 0.75rem; text-transform: uppercase;">&bull; ${r.urgency}</span>
            </div>
            <div style="font-size: 0.825rem; color: #555;">
              <i class="fa-solid fa-hospital" style="color: #64152F;"></i> ${r.hospitalName}, ${r.hospitalCity} &bull; Required By: ${r.requiredDate}
            </div>
          </div>
          <div>
            <button class="btn btn-sm btn-primary" onclick="window.LifeLinkApp.donorVolunteerForHospitalRequest('${r.id}', '${r.hospitalName}')">
              <i class="fa-solid fa-hand-holding-heart"></i> I Can Donate
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  calculateCooldown(donor) {
    const cooldownBar = document.getElementById("cooldown-progress-bar");
    const cooldownText = document.getElementById("cooldown-status-text");
    if (!cooldownBar || !cooldownText) return;

    if (!donor.lastDonationDate) {
      cooldownBar.style.width = "100%";
      cooldownBar.style.backgroundColor = "var(--success)";
      cooldownText.textContent = "Eligible to donate today! (No recent donation recorded)";
      return;
    }

    const lastDate = new Date(donor.lastDonationDate);
    const today = new Date();
    const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
    const targetDays = 90; // Standard 90 days medical interval

    if (diffDays >= targetDays) {
      cooldownBar.style.width = "100%";
      cooldownBar.style.backgroundColor = "var(--success)";
      cooldownText.textContent = `Eligible to donate today! (${diffDays} days since last donation on ${lastDate.toLocaleDateString('en-IN')})`;
    } else {
      const percent = Math.min(100, Math.floor((diffDays / targetDays) * 100));
      const remainingDays = targetDays - diffDays;
      cooldownBar.style.width = `${percent}%`;
      cooldownBar.style.backgroundColor = "var(--warning)";
      cooldownText.textContent = `Cooldown active: ${remainingDays} days remaining before next safe donation (${diffDays}/90 days elapsed)`;
    }
  }

  donorLogNewDonation() {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) return;

    window.LifeLinkDB.logDonation(user.donorId);
    this.showToast("Donation Recorded!", "Thank you for saving lives! Your donation counter and medical cooldown timer have been updated.", "success");
    this.renderDonorDashboard();
    this.setupImpactCounters();
  }

  renderDonorInquiries(donorId) {
    const container = document.getElementById("donor-inbox-list");
    if (!container) return;

    const inquiries = window.LifeLinkDB.getContactRequests(donorId);
    if (inquiries.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 2.5rem; color: #777078;">
          <i class="fa-regular fa-envelope-open" style="font-size: 2.5rem; color: #D8B7BF; margin-bottom: 0.75rem;"></i>
          <p style="margin: 0;">No direct patient appeals right now. When requesters contact you through Find Donors, their appeals will appear here for your approval.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = inquiries.map(inq => {
      const isAccepted = inq.status === "Accepted";
      const isCompleted = inq.status === "Completed";
      const isDeclined = inq.status === "Declined";
      const isPending = !isAccepted && !isCompleted && !isDeclined;

      let statusBadge = '';
      if (isAccepted) {
        statusBadge = `<span class="donor-status-pill status-available"><i class="fa-solid fa-circle-check"></i> Approved & Accepted</span>`;
      } else if (isCompleted) {
        statusBadge = `<span class="donor-status-pill" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE;"><i class="fa-solid fa-award"></i> Completed</span>`;
      } else if (isDeclined) {
        statusBadge = `<span class="donor-status-pill" style="background: #F3F4F6; color: #6B7280; border: 1px solid #E5E7EB;">Declined</span>`;
      } else {
        statusBadge = `<span class="donor-status-pill status-cooldown"><i class="fa-solid fa-clock"></i> Action Needed: Pending Approval</span>`;
      }

      return `
        <div style="background: #FFF; border: 1px solid var(--blush-border); border-radius: var(--radius-md); padding: 1.25rem; margin-bottom: 1rem; box-shadow: var(--shadow-subtle);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
            <div>
              <h4 style="margin: 0; color: #3D0B1D; font-size: 1.05rem;">Appeal for: <strong>${inq.patientName}</strong> (${inq.urgency})</h4>
              <span style="font-size: 0.75rem; color: #777;">Reference: ${inq.id} &bull; Received ${new Date(inq.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            <div>${statusBadge}</div>
          </div>
          <p style="font-size: 0.875rem; color: #555; margin-bottom: 0.65rem;">
            <strong>Hospital:</strong> ${inq.hospitalName} &bull; <strong>Requester:</strong> ${inq.requesterName} (<a href="tel:${inq.requesterContact}">${inq.requesterContact}</a>)
          </p>
          <div style="background: #F8EDEF; padding: 0.65rem 0.85rem; border-radius: 6px; font-size: 0.825rem; color: #333; margin-bottom: 0.85rem;">
            "${inq.message}"
          </div>
          <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center;">
            ${isPending ? `
              <button class="btn btn-sm btn-success" onclick="window.LifeLinkApp.donorApproveRequest('${inq.id}', '${inq.patientName}')">
                <i class="fa-solid fa-check"></i> Approve & Accept Request
              </button>
              <button class="btn btn-sm btn-outline" style="color: var(--emergency); border-color: var(--emergency);" onclick="window.LifeLinkApp.donorDeclineRequest('${inq.id}')">
                <i class="fa-solid fa-xmark"></i> Decline
              </button>
            ` : ''}

            ${isAccepted ? `
              <button class="btn btn-sm btn-primary" onclick="window.LifeLinkApp.donorCompleteDonation('${inq.id}', '${inq.patientName}')">
                <i class="fa-solid fa-heart-circle-check"></i> Mark Donation Completed at Hospital
              </button>
            ` : ''}

            ${!isDeclined ? `
              <a href="tel:${inq.requesterContact}" class="btn btn-sm btn-secondary">
                <i class="fa-solid fa-phone"></i> Call Requester
              </a>
              <a href="https://wa.me/91${inq.requesterContact}?text=${encodeURIComponent(`Hello ${inq.requesterName}, I am your LifeLink voluntary donor for patient ${inq.patientName}. I have accepted your request and am ready to coordinate.`)}" 
                 target="_blank" class="btn btn-sm btn-success">
                <i class="fa-brands fa-whatsapp"></i> WhatsApp
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  donorDeleteAccount() {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) return;

    if (confirm("Are you completely sure you want to permanently delete your LifeLink account and remove your donor profile from public search? This action cannot be undone.")) {
      window.LifeLinkDB.deleteDonor(user.donorId);
      window.LifeLinkAuth.logout();
      this.showToast("Account Deleted", "Your account and personal data have been completely expunged in accordance with privacy safeguards.", "info");
      window.location.hash = "#home";
    }
  }

  donorExportData() {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) return;

    const donor = window.LifeLinkDB.getDonorById(user.donorId);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(donor, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `LifeLink_Profile_${donor.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    this.showToast("Data Exported", "Your personal data export has been downloaded.", "success");
  }

  // ==========================================
  // AUTHENTICATION UI UPDATES
  // ==========================================
  handleAuthChange(user) {
    const authActions = document.getElementById("nav-auth-actions");
    const mobileAuth = document.getElementById("mobile-auth-actions");
    const registrationEmail = document.getElementById("reg-email");

    if (registrationEmail && window.LifeLinkFirebase.isCloudActive) {
      registrationEmail.readOnly = true;
      registrationEmail.value = user ? user.email : "";
    }

    if (!authActions) return;

    if (user) {
      const isAdm = user.role === "admin";
      const dashHash = isAdm ? "#admin-dashboard" : "#donor-dashboard";
      const dashLabel = isAdm ? "Admin Dashboard" : "My Dashboard";

      authActions.innerHTML = `
        <a href="${dashHash}" class="btn btn-sm btn-secondary">
          <i class="fa-solid ${isAdm ? 'fa-shield-halved' : 'fa-gauge-high'}"></i> ${dashLabel}
        </a>
        <button class="btn btn-sm btn-outline" onclick="window.LifeLinkAuth.logout()">
          <i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out
        </button>
      `;

      if (mobileAuth) {
        mobileAuth.innerHTML = `
          <div style="font-size: 0.85rem; color: #777; margin-bottom: 0.5rem;">Signed in as <strong class="mobile-auth-name"></strong></div>
          <a href="${dashHash}" class="btn btn-sm btn-primary" style="width: 100%; margin-bottom: 0.5rem;">
            ${dashLabel}
          </a>
          <button class="btn btn-sm btn-outline" onclick="window.LifeLinkAuth.logout()" style="width: 100%;">
            Sign Out
          </button>
        `;
        mobileAuth.querySelector(".mobile-auth-name").textContent = user.name;
      }
    } else {
      authActions.innerHTML = `
        <button class="btn btn-sm btn-outline" onclick="window.LifeLinkApp.openModal('login-modal')">
          <i class="fa-solid fa-arrow-right-to-bracket"></i> Sign In
        </button>
        <a href="#register" class="btn btn-sm btn-primary">
          <i class="fa-solid fa-hand-holding-heart"></i> Become a Donor
        </a>
      `;

      if (mobileAuth) {
        mobileAuth.innerHTML = `
          <button class="btn btn-sm btn-outline" onclick="window.LifeLinkApp.openModal('login-modal')" style="width: 100%; margin-bottom: 0.5rem;">
            Sign In
          </button>
          <a href="#register" class="btn btn-sm btn-primary" style="width: 100%;">
            Become a Donor
          </a>
        `;
      }
    }
  }

  async signInWithGoogle() {
    try {
      const user = await window.LifeLinkAuth.signInWithGoogle();
      this.closeModal("login-modal");
      this.showToast("Signed In", `Welcome, ${user.name}.`, "success");
      if (user.role === "admin") {
        window.location.hash = "#admin-dashboard";
      }
    } catch (err) {
      this.showToast("Google Sign-In Failed", err.message, "error");
    }
  }

  async signInWithEmailPassword() {
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
      const user = await window.LifeLinkAuth.signInWithEmailPassword(email, password);
      this.closeModal("login-modal");
      this.showToast("Signed In", `Welcome, ${user.name}.`, "success");
      if (user.role === "admin") {
        window.location.hash = "#admin-dashboard";
      }
    } catch (err) {
      this.showToast("Email Sign-In Failed", err.message, "error");
    }
  }

  // ==========================================
  // MODALS & TOAST NOTIFICATIONS
  // ==========================================
  setupModals() {
    // Backdrop click listener to close modals
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.classList.remove("active");
        }
      });
    });
  }

  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("active");
  }

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("active");
  }

  showToast(title, message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    const iconClass = type === "success" 
      ? "fa-solid fa-circle-check" 
      : type === "error" 
      ? "fa-solid fa-triangle-exclamation" 
      : "fa-solid fa-circle-info";

    toast.innerHTML = `
      <i class="${iconClass} toast-icon"></i>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(20px)";
      setTimeout(() => toast.remove(), 250);
    }, 4500);
  }

  // Edit Profile Handlers
  openEditProfileModal() {
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) {
      this.showToast("Profile Error", "No linked donor profile found for active session.", "error");
      return;
    }

    const donor = window.LifeLinkDB.getDonorById(user.donorId);
    if (!donor) return;

    document.getElementById("edit-prof-name").value = donor.fullName;
    document.getElementById("edit-prof-age").value = donor.age;
    document.getElementById("edit-prof-phone").value = donor.contactNumber;
    document.getElementById("edit-prof-pincode").value = donor.pinCode;
    document.getElementById("edit-prof-consent-public").checked = !!donor.consentPublicSearch;

    const stateSelect = document.getElementById("edit-prof-state");
    const states = Object.keys(LIFELINK_CONFIG.GEO_DATA);
    
    stateSelect.innerHTML = `<option value="">Select State</option>` + states.map(s => `<option value="${s}" ${s === donor.state ? 'selected' : ''}>${s}</option>`).join('');
    document.getElementById("edit-prof-city").value = donor.city;

    this.openModal("edit-profile-modal");
  }

  saveDonorProfile(event) {
    event.preventDefault();
    const user = window.LifeLinkAuth.getCurrentUser();
    if (!user || !user.donorId) return;

    const fullName = document.getElementById("edit-prof-name").value.trim();
    const age = parseInt(document.getElementById("edit-prof-age").value, 10);
    const contactNumber = document.getElementById("edit-prof-phone").value.trim();
    const state = document.getElementById("edit-prof-state").value;
    const city = document.getElementById("edit-prof-city").value.trim();
    const pinCode = document.getElementById("edit-prof-pincode").value.trim();
    const consentPublic = document.getElementById("edit-prof-consent-public").checked;

    if (!/^[6-9]\d{9}$/.test(contactNumber)) {
      this.showToast("Invalid Mobile", "Please enter a valid 10-digit Indian mobile number.", "error");
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pinCode)) {
      this.showToast("Invalid PIN Code", "Please enter a 6-digit Indian Postal PIN code starting with a non-zero digit.", "error");
      return;
    }

    try {
      window.LifeLinkDB.updateDonor(user.donorId, {
        fullName,
        age,
        contactNumber,
        state,
        city,
        pinCode,
        consentPublicSearch: consentPublic
      });

      this.closeModal("edit-profile-modal");
      this.showToast("Profile Updated", "Your profile details have been saved successfully.", "success");
      this.renderDonorDashboard();
      this.renderDonorResults();
    } catch (e) {
      this.showToast("Save Failed", e.message, "error");
    }
  }

  // State & City Dropdown Populators
  setupStateAndCityDropdowns() {
    const states = Object.keys(LIFELINK_CONFIG.GEO_DATA);
    
    // Donor registration uses free text for city/locality so every postal area is supported.
    const regState = document.getElementById("reg-state");
    if (regState) {
      regState.innerHTML = `<option value="">Select State</option>` + states.map(s => `<option value="${s}">${s}</option>`).join('');
    }

    // Blood Request State & City
    const reqState = document.getElementById("req-state");
    const reqCity = document.getElementById("req-city");
    if (reqState && reqCity) {
      reqState.innerHTML = `<option value="">Select State</option>` + states.map(s => `<option value="${s}">${s}</option>`).join('');
      reqState.addEventListener("change", () => {
        const cities = LIFELINK_CONFIG.GEO_DATA[reqState.value] || [];
        reqCity.innerHTML = `<option value="">Select City</option>` + cities.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
      });
    }

    // Filter State
    const filterState = document.getElementById("filter-state");
    if (filterState) {
      filterState.innerHTML = `<option value="ALL">All States in India</option>` + states.map(s => `<option value="${s}">${s}</option>`).join('');
    }
  }

  // System Database Reset Helper
  resetDemoDatabase() {
    if (confirm("Reset local database to initial demonstration dataset with realistic Indian donors and requests?")) {
      window.LifeLinkDB.resetToDefaultData();
      this.setupImpactCounters();
      this.renderDonorResults();
      this.showToast("Database Reset", "LifeLink has been re-seeded with realistic demonstration data.", "success");
      if (this.currentView === "admin-dashboard") {
        this.renderAdminDashboard();
      }
    }
  }
}

// Instantiate Global App on DOM Ready
document.addEventListener("DOMContentLoaded", () => {
  window.LifeLinkApp = new LifeLinkApplication();
});
