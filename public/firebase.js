
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    getAnalytics,
    isSupported
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";

// ============================================
// KHUMBULA FIREBASE CONFIGURATION
// ============================================

const firebaseConfig = {
    apiKey: "AIzaSyBfuA7I-yKTiTDytNl8NfPm4DXnqES9t9o",
    authDomain: "khumbula-144db.firebaseapp.com",
    projectId: "khumbula-144db",
    storageBucket: "khumbula-144db.firebasestorage.app",
    messagingSenderId: "303262158172",
    appId: "1:303262158172:web:e7859784411dd558298599",
    measurementId: "G-LY8N65GST1"
};

// ============================================
// INITIALISE FIREBASE
// ============================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

// ============================================
// FIREBASE ANALYTICS
// ============================================

let analytics = null;

const analyticsReady = isSupported()
    .then((supported) => {
        if (supported) {
            analytics = getAnalytics(app);
        }

        return analytics;
    })
    .catch((error) => {
        console.warn("Firebase Analytics unavailable:", error);
        return null;
    });

// ============================================
// EXPORT FIREBASE SERVICES
// ============================================

export {
    app,
    auth,
    db,
    analytics,
    analyticsReady
};
