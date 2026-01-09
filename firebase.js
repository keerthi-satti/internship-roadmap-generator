// firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDlwMMTo9pVWdjAkjNsPxa_BO45GIHV3bc",
  authDomain: "internship-readiness-2.firebaseapp.com",
  projectId: "internship-readiness-2",
  storageBucket: "internship-readiness-2.firebasestorage.app",
  messagingSenderId: "519135854530",
  appId: "1:519135854530:web:5dd2f98bdaf5a556b8605b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

export { auth, db, provider };
