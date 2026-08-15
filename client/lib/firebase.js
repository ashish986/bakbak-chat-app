import { initializeApp } from "firebase/app";

import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAxa_zw1hg_lYszbEqIqa_FZPvBFh8epXo",
  authDomain: "upcsc-authnticator.firebaseapp.com",
  databaseURL: "https://upcsc-authnticator.firebaseio.com",
  projectId: "upcsc-authnticator",
  storageBucket: "upcsc-authnticator.firebasestorage.app",
  messagingSenderId: "1028458366583",
  appId: "1:1028458366583:web:15220104b966fac60d6872"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider =
  new GoogleAuthProvider();