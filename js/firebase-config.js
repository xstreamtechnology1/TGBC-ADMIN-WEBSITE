// Firebase Modular SDK Initialization for Admin Dashboard
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

// Web App Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyA24_ej3_ZtWWMemHF6f_anvRkkBfMv5L0",
  authDomain: "throne-app-project.firebaseapp.com",
  projectId: "throne-app-project",
  storageBucket: "throne-app-project.firebasestorage.app",
  messagingSenderId: "927530605796",
  appId: "1:927530605796:web:c11e2f84999bc73a3e60f1",
  measurementId: "G-BNMV2F0T9N"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);
