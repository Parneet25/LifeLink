# LifeLink — Blood Donation Management System
> **"Every Drop Connects a Life."**  
> *A community-first platform for voluntary blood donor coordination across India.*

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
6. **Administrative Operations Dashboard**: Firestore-backed management tables for donors and blood requests, claim-protected status controls (`Pending` → `In Progress` → `Fulfilled` / `Cancelled`), and **Chart.js visual analytics** (Donors by Blood Group, Requests by Status, Top Cities).
7. **Personal Donor Dashboard**: Authenticated donor portal featuring a **1-Click Availability Toggle**, medical donation cooldown progress tracker (90 days interval), donation history logger, incoming emergency appeals inbox, account deletion, and JSON export.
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
- **Authentication**: Firebase modular Google and email/password sign-in. Admin access requires a verified Firebase custom claim; an email address alone does not grant privileges.
- **Storage Layer**: `LifeLinkDB` uses Cloud Firestore. Public donor/request summaries are separated from private profiles and request details using Firestore Security Rules.

---

## 📁 5. Folder Structure

```
lifelink/
│
├── index.html                  # Main Single-Page Application (SPA)
├── standalone.html             # Redirects to the shared modular application in index.html
├── server.ps1                  # PowerShell HTTP static server (Port 8090)
├── start.bat                   # 1-Click Windows launch script
├── firestore.rules             # Firestore Security Rules (ownership, privacy, admin claims)
├── firebase.json               # Firebase CLI rules, Functions and emulator configuration
├── .firebaserc                 # Existing Firebase project alias
├── README.md                   # Complete platform and deployment guide
├── package.json                # Firestore rules emulator test commands
├── functions/
│   ├── index.js                # Trusted account deletion callable
│   └── scripts/
│       └── set-admin-claim.mjs # Trusted custom-claim provisioning
├── tests/
│   └── firestore.rules.test.mjs # Firestore Security Rules emulator tests
│
├── css/
│   └── style.css               # Comprehensive Burgundy/Wine Design System
│
├── js/
│   ├── config.js               # Application configuration, geocoding & Indian cities dataset
│   ├── firebase-config.js      # Firebase Cloud Firestore & Auth connector
│   ├── db.js                   # Asynchronous Cloud Firestore data layer
│   ├── auth.js                 # Firebase Authentication and custom-claim roles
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
2. A PowerShell lightweight server will spin up at `http://localhost:8090/` and automatically launch your default browser!

### Local Firebase emulators
The frontend server does not start Firebase services. For isolated local testing, open a second terminal in the project folder and run:

```powershell
firebase emulators:start --project demo-lifelink-rules-test --only auth,firestore,functions
```

This starts Auth on port `9099`, Firestore on `8080`, and Functions on `5001`. When the frontend is served from `localhost` or `127.0.0.1`, it connects to these emulators instead of production Firebase. Use synthetic data only; do not import production records.

### Option C: Direct Browser Opening
Do not open the HTML via `file://`. Firebase modular imports and Google sign-in require an HTTP origin. Use the included server or VS Code Live Server.

## 🌐 7. Deploy on GitHub Pages

The repository includes a GitHub Actions workflow that publishes the project from the `main` branch. In GitHub, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. Each push to `main` then deploys the site at:

`https://parneet25.github.io/LifeLink/`

Keep the project folders (`css/`, `js/`, and `assets/`) alongside `index.html`; its relative asset paths are designed to work from the repository subpath. GitHub Pages serves the frontend; Firebase Authentication, Firestore, and Cloud Functions provide the backend.

---

## 🔑 8. Sign-In

Sign in with **Continue with Google** or create/sign in with a Firebase **email and password** account. Email/password accounts must verify their email before registering a donor profile. A verified donor account does not receive admin rights unless a trusted operator sets the Firebase custom claim.

---

## ☁️ 9. Firebase Backend Setup

The app's existing Firebase project is `lifelink-658e8`; the public web-app configuration is in `js/firebase-config.js`. It is normal for Firebase Web API keys and app IDs to be present in browser code. Never put a service-account key or Admin SDK credential in this repository.

### Firebase Console steps
1. Select the `lifelink-658e8` project in the [Firebase Console](https://console.firebase.google.com/).
2. In **Authentication → Sign-in method**, enable **Email/Password** and **Google**. Configure the Google support email.
3. In **Authentication → Settings → Authorized domains**, ensure `parneet25.github.io` is present; add `localhost` for local testing.
4. In **Firestore Database**, create the database in `asia-south1` (Mumbai) to align with the configured Cloud Function region, if the database does not already exist. Firestore location cannot be changed after creation. Review [Firestore pricing](https://firebase.google.com/pricing) before production use.
5. In **Project settings → General → Your apps**, verify that the Web App values match `js/firebase-config.js`.
6. Enable billing (Blaze) if required to deploy Cloud Functions, and review the project's billing limits and alerts.

### Deploy rules and account-deletion function
Install the Firebase CLI, authenticate as a project operator, and from this repository run:

```powershell
firebase login
firebase use lifelink-658e8
npm.cmd --prefix functions install
firebase deploy --only firestore:rules,functions
```

The `submitBloodRequest` callable validates consent and atomically stores public tracking summaries and private request details; clients cannot create or edit those Firestore records directly. Contact relay and volunteer-interest writes require explicit consent and a server timestamp validated by Firestore Rules. Request ownership is kept in private details and a private per-user index, not in the public summary. `deleteMyAccount` is the trusted callable used by self-service account deletion. Both functions run in `asia-south1` on Node.js 22. Account deletion removes the signed-in user's profile, donor summary, contact requests, owned blood requests and their private subdocuments before deleting their Firebase Auth account.

### Firebase App Check and request protection
Both callable functions enforce Firebase App Check. Register the web app with the reCAPTCHA Enterprise provider in **Firebase Console → Security → App Check**, then put the provider's public site key in `js/config.js` as `APP_CHECK_SITE_KEY`. Keep the reCAPTCHA secret key in the Console only. Add the production website domains to the provider's allowed domains before enabling Functions enforcement. Until the site key is configured, callable requests intentionally fail closed. Guest blood-request calls are limited to 5 per IP per 15-minute window and 20 per IP per UTC day. Configure a Firestore TTL policy for `guestRequestRateLimits.expireAt` to clean up expired limiter documents.

When the frontend runs on `localhost` or `127.0.0.1`, it uses the `demo-lifelink-rules-test` emulators and skips `initializeAppCheck`; demo projects have no live App Check backend, so this avoids a cloud token exchange. The local debug-token flag is inert in this mode. Production hosts continue to initialize the reCAPTCHA Enterprise provider. Since both callables still enforce App Check, calls from the local frontend without an App Check token are rejected by the Functions emulator; emulator tests use a test-only provider and do not verify production attestation.

### Migrate existing request ownership
Existing request summaries created by the earlier backend may still contain `createdByUid`. Before considering those records private, authenticate the Admin SDK with Application Default Credentials and run the migration in dry-run mode:

```powershell
npm.cmd --prefix functions run migrate-request-ownership
```

Review the candidate count, then apply the migration explicitly:

```powershell
npm.cmd --prefix functions run migrate-request-ownership -- --apply
```

The migration moves ownership into each private details document and the owner's private request index, then whitelists public summary fields and removes `createdByUid` and other unrecognized fields. It is safe to rerun; it only processes summaries that still contain a string creator UID. It skips records whose private owner conflicts with the summary owner; resolve those conflicts manually before rerunning.

### Grant or revoke the administrator role
The frontend never elevates a user based only on their email. Register/sign in the designated administrator (`parneet250708@gmail.com`) and verify that address in Firebase Authentication. Obtain that account's Firebase Auth UID from **Authentication → Users**. Then, on a trusted operator workstation, authenticate the Firebase Admin SDK using Application Default Credentials (for example `gcloud auth application-default login`) and run:

```powershell
npm.cmd --prefix functions run set-admin-claim -- <firebase-auth-uid>
```

To revoke the claim, append `--revoke` after the UID. The provisioning script checks that the account's verified email matches the configured administrator address. Do not download or commit a service-account private key. After changing claims, the user must sign out and back in (or refresh the ID token).

### Collections and privacy model
- `users/{uid}`: account and private donor profile; readable by that user and the claim-authorized admin.
- `donors/{uid}`: minimal masked public-search summary. The PIN code is exposed for search only when public search consent is opted in. Phone, email, age, gender and full name are not public.
- `bloodRequests/{requestId}`: status/tracking summary; requester and patient details are under `private/details`, readable only by the authenticated owner and admin.
- `contactRequests/{requestId}`: requester contact details shared only with the addressed donor, the authenticated requester (when signed in), and admin.

Deploy `firestore.rules` before accepting real data. Public request tracking intentionally exposes only the request summary and status, never its private subdocument.

### Legacy browser records
Old localStorage records are **not uploaded automatically**. Earlier versions included seeded demo data and browser-stored passwords, so automatic migration could publish fake records or credentials. On the existing browser, use the app's `LifeLinkApp.exportLegacyBrowserRecords()` from the developer console to download donor/request/contact data as JSON. It leaves the original browser data intact and excludes the legacy user/session keys. Review and obtain consent before manually re-registering genuine donor information; do not bulk-import old records directly into production.

### Tests
Install Node.js 24.12+ and a Java runtime (required by the Firestore emulator), then run the migration-free emulator regression tests with:

```powershell
npm.cmd install
firebase emulators:exec --project demo-lifelink-rules-test --only auth,firestore,functions "node --test --test-skip-pattern=migration tests/firestore.rules.test.mjs"
```

This command runs the Authentication, Firestore, and Functions emulators and skips migration-named tests. It covers donor summary creation, public/private request data, owner/admin access, callable consent, App Check rejection without a token, guest rate limiting, and account deletion. The `test:rules` npm script uses the same skip pattern; it does not execute the standalone ownership migration.

Run the complete local test suite with:

```powershell
npm.cmd test
```

---

## 🗺️ 10. Google Maps Configuration (Optional)

By default, LifeLink uses **Leaflet + OpenStreetMap**, which is 100% free and requires **zero API keys**. If you wish to switch to Google Maps:
1. Get an API key from [Google Cloud Console](https://console.cloud.google.com/) with **Maps JavaScript API** enabled.
2. In `js/config.js`, set:
   ```javascript
   GOOGLE_MAPS_API_KEY: "AIzaSyYourGoogleMapsApiKeyHere"
   ```

---

## 🛡️ 11. Security, Privacy & Medical Disclaimers

1. **Community Coordination Platform**: LifeLink helps people connect voluntary blood donors with blood requests. It is not a licensed blood bank or emergency dispatch service.
2. **Clinical Authority**: Final blood compatibility, donor eligibility, and transfusion protocols belong exclusively to qualified medical doctors and authorized blood transfusion centers.
3. **Privacy Protection by Design**: Phone numbers and exact home coordinates are never publicly rendered to protect donors against web scraping and unsolicited marketing.
4. **Account Controls**: Donors can change public-search consent, export their personal data as JSON, or delete their account and associated records.

---

*LifeLink &bull; Community Blood Donation Network &bull; 2027*
