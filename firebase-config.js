/**
 * SeatSense Firebase Configuration
 * Replace these placeholder values with your actual Firebase project config.
 * 
 * Steps to get your config:
 * 1. Go to https://console.firebase.google.com/
 * 2. Create a project called "SeatSense"
 * 3. Add a Web App
 * 4. Copy the firebaseConfig object below
 * 5. Enable Firestore Database (test mode)
 * 6. Enable Authentication → Email/Password
 * 7. Create admin user: admin@seatsense.io / admin123
 */

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Track if Firebase is properly configured
let firebaseReady = false;

/**
 * Initialize Firebase services.
 * Falls back gracefully to local-only mode if config is placeholder.
 */
function initFirebase() {
  try {
    if (firebaseConfig.apiKey === "YOUR_API_KEY") {
      console.warn("⚠️ Firebase not configured. Running in local-only mode.");
      console.warn("   Edit firebase-config.js with your Firebase project credentials.");
      firebaseReady = false;
      return false;
    }

    firebase.initializeApp(firebaseConfig);
    firebaseReady = true;
    console.log("✅ Firebase initialized successfully.");
    return true;
  } catch (error) {
    console.error("❌ Firebase initialization failed:", error);
    firebaseReady = false;
    return false;
  }
}

/**
 * Get Firestore database reference.
 */
function getFirestore() {
  if (!firebaseReady) return null;
  return firebase.firestore();
}

/**
 * Get Firebase Auth reference.
 */
function getAuth() {
  if (!firebaseReady) return null;
  return firebase.auth();
}

// Initialize on load
const isFirebaseActive = initFirebase();
