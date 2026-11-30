import { getApp, getApps, initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Web app config of the Firebase project "project-502".
// (Analytics is intentionally not used: it is not supported in React Native.)
export const firebaseConfig = {
  apiKey: 'AIzaSyD3fqRU45zxDIfONVbRtBUHKUGYDzB1egI',
  authDomain: 'project-502-ca93c.firebaseapp.com',
  databaseURL: 'https://project-502-ca93c-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'project-502-ca93c',
  storageBucket: 'project-502-ca93c.firebasestorage.app',
  messagingSenderId: '21635719226',
  appId: '1:21635719226:web:4d7f6faa36bc26772ad503',
  measurementId: 'G-FXKCP39TLS',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

/** Realtime Database: game history now, multiplayer rooms later. */
export const db = getDatabase(app);
