
// FIX: Using legacy compatibility imports to resolve property 'apps' and 'app' errors in Firebase 9+ environments.
// Note: Core communication remains via WebSocket as per requirements.
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/database';

const firebaseConfig = {
  apiKey: process.env.API_KEY || "PLACEHOLDER_API_KEY",
  authDomain: "streamflow-pro.firebaseapp.com",
  databaseURL: "https://streamflow-pro-default-rtdb.firebaseio.com",
  projectId: "streamflow-pro",
  storageBucket: "streamflow-pro.appspot.com",
  messagingSenderId: "00000000000",
  appId: "1:00000000000:web:00000000000000"
};

// Initialize Firebase using legacy v8 style
// FIX: The compatibility layer 'firebase/compat/app' correctly provides the 'apps' array and 'app' function on the default export.
const app = !firebase.apps.length ? firebase.initializeApp(firebaseConfig) : firebase.app();

export const auth = app.auth();
export const db = app.firestore(); // For wallet/credits
export const rtdb = app.database(); // For optional non-E2EE signals
