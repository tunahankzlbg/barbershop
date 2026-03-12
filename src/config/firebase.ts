import { initializeApp, getApps, getApp } from "firebase/app";
// removed initializeAuth from import
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAF6qrRAyT-43P_ZMydmV2Ccm2wHvWrjWo",
  authDomain: "berbershop-55be8.firebaseapp.com",
  projectId: "berbershop-55be8",
  storageBucket: "berbershop-55be8.firebasestorage.app",
  messagingSenderId: "698435441453",
  appId: "1:698435441453:web:8942612e15fcd94cb8b9a4"
};

// Initialize Firebase (check if already initialized for Fast Refresh)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase services with React Native Persistence
// Using require to bypass strict TypeScript type definitions for getReactNativePersistence
const { initializeAuth, getReactNativePersistence } = require('firebase/auth');

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const db = getFirestore(app);
export const storage = getStorage(app);
