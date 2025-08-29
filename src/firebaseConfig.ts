// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuUCoafpwdGnc0_Yrh5-B-06vt45MlFrc",
  authDomain: "csi-backend-ffe87.firebaseapp.com",
  projectId: "csi-backend-ffe87",
  storageBucket: "csi-backend-ffe87.appspot.com",
  messagingSenderId: "912517464390",
  appId: "1:912517464390:web:9f5182b528a9d8f58d8b4f" // This is a placeholder, replace with your actual App ID from Firebase Console
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };