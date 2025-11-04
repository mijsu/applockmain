import { initializeApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, Firestore, onSnapshot, collection } from 'firebase/firestore';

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
  childUid: string;
  date: string;
  minutesUsed: number;
}

export async function saveUsageLog(appId: string, date: string, minutesUsed: number): Promise<void> {
  const userRole = localStorage.getItem('userRole');
  const childUid = localStorage.getItem('childUid');

  if (userRole !== 'child' || !childUid) {
    console.error('Cannot save usage log: not logged in as child');
    return;
  }

  // Always save to localStorage
  const storageKey = `usage_${childUid}_${appId}_${date}`;
  localStorage.setItem(storageKey, minutesUsed.toString());

  // Save to Firebase Firestore
  try {
    const logRef = doc(collection(db, `children/${childUid}/usage`), `${appId}_${date}`);
    await setDoc(logRef, {
      id: `${childUid}_${appId}_${date}`,
      appId,
      childUid,
      appName: localStorage.getItem(`app_${appId}_name`) || 'Unknown App',
      date,
      minutesUsed,
      lastUpdated: new Date().toISOString(),
      deviceInfo: {
        platform: navigator.platform,
        userAgent: navigator.userAgent,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      }
    }, { merge: true });
  } catch (error) {
    console.error("Failed to save to Firebase:", error);
    // Continue with localStorage fallback
  }
}

export async function getUsageLog(appId: string, date: string): Promise<UsageLog | null> {
  const childUid = localStorage.getItem('childUid');
  if (!childUid) {
    console.error('Cannot get usage log: not logged in as child');
    return null;
  }

  // First try localStorage
  const storageKey = `usage_${childUid}_${appId}_${date}`;
  const stored = localStorage.getItem(storageKey);

  if (stored) {
    return {
      id: `${childUid}_${appId}_${date}`,
      appId,
      childUid,
      date,
      minutesUsed: parseInt(stored, 10)
    };
  }

  // Try Firebase
  try {
    const logId = `${appId}_${date}`;
    const docRef = doc(db, `children/${childUid}/usage`, logId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Also cache in localStorage
      localStorage.setItem(storageKey, data.minutesUsed.toString());
      return {
        id: `${childUid}_${appId}_${date}`,
        appId,
        childUid,
        date,
        minutesUsed: data.minutesUsed
      };
    }
  } catch (error) {
    console.error("Failed to fetch from Firebase:", error);
  }

  return null;
}