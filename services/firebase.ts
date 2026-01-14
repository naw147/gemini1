
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC5xVaNdFkmTiaAbnYoFSR2yF-tmoVIvJk",
  authDomain: "hgnam-df6b9.firebaseapp.com",
  databaseURL: "https://hgnam-df6b9-default-rtdb.firebaseio.com",
  projectId: "hgnam-df6b9",
  storageBucket: "hgnam-df6b9.firebasestorage.app",
  messagingSenderId: "922556015106",
  appId: "1:922556015106:web:2db39392aec6965660bd1b",
  measurementId: "G-DFLP4L2ZP5"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
