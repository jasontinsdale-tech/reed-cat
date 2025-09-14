import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBmpGqgHMq5-ryl2p-CeDe-9vb0tkdx3Sk",
  authDomain: "bookcat-84881.firebaseapp.com",
  databaseURL: "https://bookcat-84881-default-rtdb.firebaseio.com",
  projectId: "bookcat-84881",
  storageBucket: "bookcat-84881.firebasestorage.app",
  messagingSenderId: "1052324815099",
  appId: "1:1052324815099:web:fcfaccdffa4d1acd2b505e",
  measurementId: "G-4JEW4RSQW1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();