import { initializeApp } from "firebase/app";

import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDoyyXKtBcdrdw5BTFg5F3txYyv-saHB6k",
  authDomain: "bakbak-9dcce.firebaseapp.com",
  projectId: "bakbak-9dcce",
  storageBucket: "bakbak-9dcce.firebasestorage.app",
  messagingSenderId: "179245087939",
  appId: "1:179245087939:web:8c945ba4f9f9fb5ac73676",
  measurementId: "G-LF1FKSV94Z"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider =
  new GoogleAuthProvider();