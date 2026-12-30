/**
 * LIFELINK — SYSTEM CONFIGURATION & STATIC REFERENCE DATA
 * BTech CSE326 Academic Capstone Project
 */

const LIFELINK_CONFIG = {
  appName: "LifeLink",
  tagline: "Every Drop Connects a Life.",
  version: "2.4.0",
  academicCourse: "BTech CSE326 - Internet & Web Programming",
  
  // Retained only to export records from the previous browser-local version.
  LEGACY_STORAGE_KEYS: {
    DONORS: "lifelink_donors_data_v2",
    REQUESTS: "lifelink_blood_requests_v2",
    CONTACTS: "lifelink_contact_requests_v2",
    USERS: "lifelink_users_auth_v2",
    SESSION: "lifelink_active_session_v2",
    SETTINGS: "lifelink_system_settings_v2"
  },

  // Google Maps API Key Placeholder (Leaflet/OpenStreetMap is active by default as zero-dependency fallback)
  GOOGLE_MAPS_API_KEY: "",
  // Public reCAPTCHA Enterprise site key used by Firebase App Check.
  APP_CHECK_SITE_KEY: "6Le0elMuAAAAAA0IDoMOo34j6lE-NIEOShDha2cJ",

  // Standard Indian Blood Groups
  BLOOD_GROUPS: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],

  // Indian States & Major Cities for quick lookup & geocoding
  GEO_DATA: {
    "Maharashtra": [
      { name: "Mumbai", lat: 19.0760, lng: 72.8777 },
      { name: "Pune", lat: 18.5204, lng: 73.8567 },
      { name: "Nagpur", lat: 21.1458, lng: 79.0882 },
      { name: "Nashik", lat: 19.9975, lng: 73.7898 }
    ],
    "Delhi NCR": [
      { name: "New Delhi", lat: 28.6139, lng: 77.2090 },
      { name: "Noida", lat: 28.5355, lng: 77.3910 },
      { name: "Gurugram", lat: 28.4595, lng: 77.0266 }
    ],
    "Karnataka": [
      { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
      { name: "Mysuru", lat: 12.2958, lng: 76.6394 },
      { name: "Mangaluru", lat: 12.9141, lng: 74.8560 }
    ],
    "Telangana": [
      { name: "Hyderabad", lat: 17.3850, lng: 78.4867 },
      { name: "Warangal", lat: 17.9689, lng: 79.5941 }
    ],
    "Tamil Nadu": [
      { name: "Chennai", lat: 13.0827, lng: 80.2707 },
      { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
      { name: "Madurai", lat: 9.9252, lng: 78.1198 }
    ],
    "West Bengal": [
      { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
      { name: "Howrah", lat: 22.5958, lng: 88.2636 }
    ],
    "Gujarat": [
      { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
      { name: "Surat", lat: 21.1702, lng: 72.8311 },
      { name: "Vadodara", lat: 22.3072, lng: 73.1812 }
    ],
    "Rajasthan": [
      { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
      { name: "Jodhpur", lat: 26.2389, lng: 73.0243 }
    ],
    "Punjab": [
      { name: "Ludhiana", lat: 30.9010, lng: 75.8573 },
      { name: "Amritsar", lat: 31.6340, lng: 74.8723 },
      { name: "Jalandhar", lat: 31.3260, lng: 75.5762 },
      { name: "Patiala", lat: 30.3398, lng: 76.3869 },
      { name: "Bathinda", lat: 30.2110, lng: 74.9455 },
      { name: "Mohali", lat: 30.7046, lng: 76.7179 },
      { name: "Hoshiarpur", lat: 31.5143, lng: 75.9115 },
      { name: "Pathankot", lat: 32.2643, lng: 75.6421 },
      { name: "Moga", lat: 30.8165, lng: 75.1717 },
      { name: "Firozpur", lat: 30.9331, lng: 74.6225 },
      { name: "Sangrur", lat: 30.2458, lng: 75.8421 },
      { name: "Kapurthala", lat: 31.3800, lng: 75.3810 },
      { name: "Gurdaspur", lat: 32.0414, lng: 75.4031 },
      { name: "Faridkot", lat: 30.6760, lng: 74.7580 },
      { name: "Barnala", lat: 30.3819, lng: 75.5468 },
      { name: "Rupnagar", lat: 30.9661, lng: 76.5231 },
      { name: "Fazilka", lat: 30.4020, lng: 74.0280 },
      { name: "Tarn Taran", lat: 31.4519, lng: 74.9278 }
    ],
    "Haryana": [
      { name: "Gurugram", lat: 28.4595, lng: 77.0266 },
      { name: "Faridabad", lat: 28.4089, lng: 77.3178 },
      { name: "Panipat", lat: 29.3909, lng: 76.9635 },
      { name: "Ambala", lat: 30.3782, lng: 76.7767 },
      { name: "Hisar", lat: 29.1492, lng: 75.7217 },
      { name: "Karnal", lat: 29.6857, lng: 76.9905 },
      { name: "Rohtak", lat: 28.8955, lng: 76.6066 },
      { name: "Sonipat", lat: 28.9931, lng: 77.0151 }
    ],
    "Chandigarh": [
      { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
    ],
    "Uttar Pradesh": [
      { name: "Lucknow", lat: 26.8467, lng: 80.9462 },
      { name: "Kanpur", lat: 26.4499, lng: 80.3319 },
      { name: "Varanasi", lat: 25.3176, lng: 82.9739 }
    ],
    "Kerala": [
      { name: "Kochi", lat: 9.9312, lng: 76.2673 },
      { name: "Thiruvananthapuram", lat: 8.5241, lng: 76.9366 }
    ]
  }
};

// Freeze config for security in browser environment
Object.freeze(LIFELINK_CONFIG.BLOOD_GROUPS);
Object.freeze(LIFELINK_CONFIG.LEGACY_STORAGE_KEYS);
Object.freeze(LIFELINK_CONFIG);

export { LIFELINK_CONFIG };
