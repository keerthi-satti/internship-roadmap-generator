// auth.js
import { auth } from './firebase.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

export const registerUser = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        return { user: userCredential.user, error: null };
    } catch (error) {
        return { user: null, error: error.message };
    }
};

export const loginUser = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        return { user: userCredential.user, error: null };
    } catch (error) {
        return { user: null, error: error.message };
    }
};

export const logoutUser = async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Logout Error:", error);
    }
};

export const monitorAuthState = () => {
    onAuthStateChanged(auth, (user) => {
        const path = window.location.pathname;
        // Simple check for local development and deployed paths
        const isDashboard = path.includes('dashboard.html');
        const isIndex = path.endsWith('index.html') || path.endsWith('/') || !path.includes('.html');

        if (user) {
            // User is signed in
            if (isIndex && !isDashboard) {
                window.location.href = 'dashboard.html';
            }
        } else {
            // User is signed out
            if (isDashboard) {
                window.location.href = 'index.html';
            }
        }
    });
};
