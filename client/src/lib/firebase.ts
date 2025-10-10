import { initializeApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, doc, setDoc, getDoc } from 'firebase/firestore';

interface UsageLog {
  appId: string;
  date: string;
  minutesUsed: number;
}

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;

export function isFirebaseConfigured(): boolean {
  return !!import.meta.env.VITE_FIREBASE_API_KEY;
}

if (isFirebaseConfigured()) {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  try {
    firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp);
  } catch (error) {
    console.error('Failed to initialize Firebase:', error);
    firestoreDb = null;
  }
}

export const db = firestoreDb;

export async function saveUsageLog(
  appId: string,
  date: string,
  minutesUsed: number
): Promise<void> {
  const usageLog: UsageLog = { appId, date, minutesUsed };

  if (db) {
    try {
      const docRef = doc(db, 'usageLogs', `${appId}_${date}`);
      await setDoc(docRef, usageLog);
      
      localStorage.setItem(`usageLog_${appId}_${date}`, JSON.stringify(usageLog));
    } catch (error) {
      console.error('Failed to save usage log to Firestore:', error);
      
      localStorage.setItem(`usageLog_${appId}_${date}`, JSON.stringify(usageLog));
    }
  } else {
    localStorage.setItem(`usageLog_${appId}_${date}`, JSON.stringify(usageLog));
  }
}

export async function getUsageLog(
  appId: string,
  date: string
): Promise<UsageLog | null> {
  if (db) {
    try {
      const docRef = doc(db, 'usageLogs', `${appId}_${date}`);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data() as UsageLog;
        
        localStorage.setItem(`usageLog_${appId}_${date}`, JSON.stringify(data));
        return data;
      }
    } catch (error) {
      console.error('Failed to get usage log from Firestore:', error);
    }
  }

  const localData = localStorage.getItem(`usageLog_${appId}_${date}`);
  if (localData) {
    try {
      return JSON.parse(localData) as UsageLog;
    } catch (error) {
      console.error('Failed to parse usage log from localStorage:', error);
      return null;
    }
  }

  return null;
}
