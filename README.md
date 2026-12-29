# LifeLink — Blood Donation Management System
> **"Every Drop Connects a Life."**  
> *BTech CSE326 (Internet & Web Programming) Academic Capstone Project*

---

## 📌 1. Project Overview

**LifeLink** is a digital healthcare web platform designed to eliminate life-threatening delays in emergency blood procurement across India. By bridging voluntary blood donors with patients, families, and hospital wards in real-time, LifeLink provides a reliable, privacy-first alternative to unverified social media broadcasts.

The system is developed with a sophisticated **wine/burgundy design system**, role-based access control, interactive red blood cell (RBC) compatibility algorithms, geographic mapping, and medical safety cooldown enforcement (90-day intervals).

Link for the website: https://parneet25.github.io/LifeLink/

---

## 🌟 2. Key Features

### 🩸 Core Modules
1. **Dynamic Home Page & Impact Metrics**: Live calculated impact statistics and a privacy-safe map of available donor clusters, alongside database-linked totals (Total Donors, Blood Requests, Fulfilled Requests, Cities Covered).
2. **Voluntary Donor Registration**: Real-time validation (Indian phone format `[6-9]\d{9}`, Indian PIN format `[1-9]\d{5}`, age eligibility 18–65, consent checkboxes). Punjab donors can enter a city, village, or locality rather than being limited to a preset city list.
3. **Smart Donor Search & Filtering**: Multi-parameter search by Blood Group, State, City, PIN code, and Availability, with an intelligent **"Include Compatible Donors"** toggle (e.g., matching O- universal donors with B+ patients).
4. **Emergency Blood Appeal Submission**: Structured requisition form capturing hospital name, city, units required, and urgency levels (**Critical Emergency**, **Urgent**, **Routine**), generating unique reference IDs (e.g. `LL-REQ-7101`).
5. **Live Request Status Tracker**: Direct lookup tool for patients and hospital attendants to track request fulfillment.
6. **Administrative Operations Dashboard**: Real-time management tables for donors and blood requests, status transition controls (`Pending` → `In Progress` → `Fulfilled` / `Cancelled`), and **Chart.js visual analytics** (Donors by Blood Group, Requests by Status, Top Cities).
7. **Personal Donor Dashboard**: Authenticated donor portal featuring a live **1-Click Availability Toggle**, medical donation cooldown progress tracker (90 days interval), donation history logger, incoming emergency appeals inbox, and **GDPR Right-to-be-Forgotten** data deletion & JSON export.
8. **Interactive RBC Compatibility Matrix**: Clinical education grid based on ABO & Rh antigen science with interactive cell highlighting and medical disclaimers.
9. **Privacy-Safe Geographic Mapping**: Dual-engine integration (Leaflet + OpenStreetMap default zero-API-key fallback + Google Maps JavaScript API support) aggregating donors by city cluster to safeguard residential privacy.
10. **Protected Contact Relay**: Requesters contact donors via secure system notifications without publicly exposing private telephone numbers or email addresses to scrapers.

---

## 🎨 3. Brand Identity & Visual Design Tokens

- **Primary Wine**: `#64152F`
- **Deep Burgundy**: `#3D0B1D`
- **Accent Rose**: `#A63A58`
- **Soft Blush**: `#F8EDEF`
- **Warm White**: `#FFFCFA`
- **Light Background**: `#F7F4F2`
- **Main Text**: `#292329`
- **Secondary Text**: `#777078`
- **Success Emerald**: `#287A55`
- **Emergency Crimson**: `#C82333`
- **Warning Amber**: `#D97706`
- **Typography**: Inter & Outfit (Google Fonts)

---

## 🛠️ 4. Technology Stack

- **Frontend**: Semantic HTML5, CSS3 Custom Properties (CSS Variables, Flexbox, Responsive Grid), ES6+ JavaScript (Object-Oriented Single Page Application Architecture).
- **Mapping Engine**: Leaflet 1.9.4 & OpenStreetMap (Active Default) with Google Maps JavaScript API integration hooks.
- **Data Visualization**: Chart.js 4.4.0 (Interactive Canvas Charts).
- **Icons & Graphics**: Font Awesome 6.4.2 CDN, Custom Scalable SVG Vector Illustrations.
- **Authentication**: Firebase Google and email/password sign-in; `parneet250708@gmail.com` is the configured administrator.
- **Storage Layer**: `LifeLinkDB` currently uses browser local storage. Donor profiles and requests are not yet shared between visitors or devices; Firestore data migration is still required.

---

## 📁 5. Folder Structure

```
lifelink/
│
├── index.html                  # Main Single-Page Application (SPA)
├── standalone.html             # Self-contained, zero-dependency single-file version for VS Code
├── server.ps1                  # PowerShell HTTP static server (Port 8080)
├── start.bat                   # 1-Click Windows launch script
├── firestore.rules             # Production Firebase Security Rules (RBAC & Privacy)
├── .env.example                # Environment variables configuration template
├── README.md                   # Complete academic documentation & viva guide
│
├── css/
│   └── style.css               # Comprehensive Burgundy/Wine Design System
│
├── js/
│   ├── config.js               # Application configuration, geocoding & Indian cities dataset
│   ├── firebase-config.js      # Firebase Cloud Firestore & Auth connector
│   ├── db.js                   # Local persistent database engine & realistic seed data
│   ├── auth.js                 # Role-Based Access Control (Admin, Donor, Guest)
│   ├── compatibility.js        # Red blood cell compatibility matrix & clinical data
│   ├── map.js                  # Leaflet & Google Maps dual mapping engine
│   └── app.js                  # Main UI controller, routing, validation & dashboards
│
└── assets/
    ├── icons/
    │   └── logo.svg            # Custom LifeLink brand emblem
    └── illustrations/
        └── hero-healthcare.svg # Scalable healthcare technology hero vector
```

---

## 🚀 6. How to Run on VS Code

### Option A: Standard Project (Recommended)
1. Open **Visual Studio Code**.
2. Click **File -> Open Folder...** and select the `lifelink` directory:
   ```
   C:\Users\HP\.gemini\antigravity\scratch\lifelink
   ```
3. Install the popular VS Code extension **"Live Server"** (by Ritwick Dey) if you haven't already.
4. Right-click on `index.html` in the VS Code file explorer and click **"Open with Live Server"**.
5. Your browser will automatically open: `http://127.0.0.1:5500/index.html`

### Option B: 1-Click Launch (Windows Batch File)
1. In the `lifelink` folder, double-click `start.bat`.
2. A PowerShell lightweight server will spin up at `http://localhost:8080/` and automatically launch your default browser!

### Option C: Direct Browser Opening
1. Double-click `index.html` or `standalone.html` to open directly via file protocol (`file:///...`). All local storage persistence, charts, maps, and forms work immediately!

## 🌐 7. Deploy on GitHub Pages

The repository includes a GitHub Actions workflow that publishes the project from the `main` branch. In GitHub, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. Each push to `main` then deploys the site at:

`https://parneet25.github.io/LifeLink/`

Keep the project folders (`css/`, `js/`, and `assets/`) alongside `index.html`; its relative asset paths are designed to work from the repository subpath. GitHub Pages hosts static files only. Google sign-in authenticates users, but donor profiles and requests remain in the current browser's local storage and are not shared between visitors or devices.

---

## 🔑 8. Sign-In

Sign in with **Continue with Google** or an existing Firebase **email and password** account. The email `parneet250708@gmail.com` receives the administrator role when its email is verified; all other accounts receive the donor role. Users must register a donor profile before opening their donor dashboard.

---

## ☁️ 9. Firebase Sign-In Setup

The Firebase Web App config is set in `js/firebase-config.js`. To enable sign-in in the Firebase Console:
1. Open **Authentication → Sign-in method** and enable **Google** and **Email/Password**, then save. Choose a support email for Google sign-in.
2. Open **Authentication → Settings → Authorized domains** and add the deployed host, such as `parneet25.github.io`. Add `localhost` if testing on a local web server.
3. Create or import email/password accounts in **Authentication → Users**. Users can then sign in with those credentials on LifeLink; no additional Google OAuth permissions are requested for email/password sign-in.

The administrator email is set in both `js/firebase-config.js` and `firestore.rules`. The rules file's admin check does not make the application's local-storage data cloud-backed. Do not deploy the current Firestore rules for a real public donor database without reviewing and hardening the collection access rules first. Shared donor/request data needs a Firestore integration and privacy-focused rules before public use.

---

## 🗺️ 10. Google Maps Configuration (Optional)

By default, LifeLink uses **Leaflet + OpenStreetMap**, which is 100% free and requires **zero API keys**. If you wish to switch to Google Maps:
1. Get an API key from [Google Cloud Console](https://console.cloud.google.com/) with **Maps JavaScript API** enabled.
2. In `js/config.js`, set:
   ```javascript
   GOOGLE_MAPS_API_KEY: "AIzaSyYourGoogleMapsApiKeyHere"
   ```

---

## 🛡️ 11. Security, Privacy & Academic Disclaimers

1. **Academic Capstone Prototype**: LifeLink is an educational project created for **BTech CSE326**. It is not an authorized blood bank or clinical diagnostic service.
2. **Clinical Authority**: Final blood compatibility, donor eligibility, and transfusion protocols belong exclusively to qualified medical doctors and authorized blood transfusion centers.
3. **Privacy Protection by Design**: Phone numbers and exact home coordinates are never publicly rendered to protect donors against web scraping and unsolicited marketing.
4. **GDPR Compliance**: Voluntary donors can toggle their discoverability, export their personal data as JSON, or permanently delete their account with a single click.

---

*LifeLink &bull; BTech CSE326 Academic Capstone Project &bull; 2026*
