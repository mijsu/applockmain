import { initializeApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, Firestore } from 'firebase/firestore';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzXldTPEWBAwW7gbiyA-_34uXwirs2Ifw",
  authDomain: "test123-3a081.firebaseapp.com",
  projectId: "test123-3a081",
  storageBucket: "test123-3a081.firebasestorage.app",
  messagingSenderId: "530748822212",
  appId: "1:530748822212:web:2e43b68ffbdc96b8a1ef91"
};

// Initialize Firebase with retry logic and connection monitoring
let app;
let auth: Auth;
let db: Firestore;
let connectionAttempts = 0;
const MAX_RETRIES = 3;

function initFirebase() {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    
    // Monitor connection status
    const connRef = doc(db, '.info/connected');
    onSnapshot(connRef, (snap) => {
      if (snap.exists()) {
        console.log('Connected to Firebase');
      } else {
        console.log('Disconnected from Firebase');
        if (connectionAttempts < MAX_RETRIES) {
          connectionAttempts++;
          console.log(`Retrying connection (${connectionAttempts}/${MAX_RETRIES})...`);
          setTimeout(initFirebase, 2000 * connectionAttempts);
        }
      }
    }, (error) => {
      console.error('Firebase connection error:', error);
      if (connectionAttempts < MAX_RETRIES) {
        connectionAttempts++;
        console.log(`Retrying connection (${connectionAttempts}/${MAX_RETRIES})...`);
        setTimeout(initFirebase, 2000 * connectionAttempts);
      }
    });

    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Firebase initialization error:', error);
    if (connectionAttempts < MAX_RETRIES) {
      connectionAttempts++;
      console.log(`Retrying initialization (${connectionAttempts}/${MAX_RETRIES})...`);
      setTimeout(initFirebase, 2000 * connectionAttempts);
    }
  }
}

initFirebase();

export { auth, db };

export interface UsageLog {
  id: string;
  appId: string;
  date: string;
  minutesUsed: number;
}

export async function saveUsageLog(appId: string, date: string, minutesUsed: number): Promise<void> {
  // Always save to localStorage
  const storageKey = `usage_${appId}_${date}`;
  localStorage.setItem(storageKey, minutesUsed.toString());

  // Save to Firebase Firestore
  try {
    const logId = `${appId}_${date}`;
    await setDoc(doc(db, 'usageLogs', logId), {
      id: logId,
      appId,
      date,
      minutesUsed,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Failed to save to Firebase:", error);
    // Continue with localStorage fallback
  }
}

export async function getUsageLog(appId: string, date: string): Promise<UsageLog | null> {
  // First try localStorage
  const storageKey = `usage_${appId}_${date}`;
  const stored = localStorage.getItem(storageKey);

  if (stored) {
    return {
      id: `${appId}_${date}`,
      appId,
      date,
      minutesUsed: parseInt(stored, 10)
    };
  }

  // Try Firebase
  try {
    const logId = `${appId}_${date}`;
    const docRef = doc(db, 'usageLogs', logId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Also cache in localStorage
      localStorage.setItem(storageKey, data.minutesUsed.toString());
      return data as UsageLog;
    }
  } catch (error) {
    console.error("Failed to fetch from Firebase:", error);
  }

  return null;
}