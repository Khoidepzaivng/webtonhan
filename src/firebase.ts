import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBF7hyUT9Y_5DJYwXzN301h7-4GYhgpo8M',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'studio-8687424225-7e45d.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'studio-8687424225-7e45d',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'studio-8687424225-7e45d.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1020330441633',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1020330441633:web:e8a114663bddbbde59e9e0'
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
