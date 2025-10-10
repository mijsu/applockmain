
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if Firebase is configured
const isFirebaseConfigured = firebaseConfig.apiKey && firebaseConfig.projectId;

// Initialize Firebase only if configured
let db: ReturnType<typeof getFirestore> | null = null;

if (isFirebaseConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    console.log("Firebase initialized successfully");
  } catch (error) {
    console.warn("Firebase initialization failed, using localStorage only:", error);
  }
}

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

  // Try to save to Firebase if configured
  if (db) {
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

  // Try Firebase if configured
  if (db) {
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
  }

  return null;
}
