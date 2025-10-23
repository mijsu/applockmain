
import { useEffect, useState } from "react";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";

export function useRemoteLock() {
  const [isRemoteLocked, setIsRemoteLocked] = useState(() => {
    // Check if we were previously locked
    const wasLocked = localStorage.getItem("isLocked") === "true";
    console.log("[Lock] Initial lock state from localStorage:", wasLocked);
    return wasLocked;
  });
  
  const db = getFirestore();

  useEffect(() => {
    const childUid = localStorage.getItem("childUid");
    console.log("[Lock] Child UID from localStorage:", childUid);
    console.log("[Lock] Current localStorage contents:", Object.entries(localStorage));
    
    if (!childUid) {
      console.warn("[Lock] No childUid found in localStorage");
      return;
    }

    console.log("[Lock] Setting up Firestore listener for commands/", childUid);
    const commandRef = doc(db, "commands", childUid);
    
    const unsubscribe = onSnapshot(commandRef, 
      (snapshot) => {
        console.log("[Lock] Received Firestore update for", childUid);
        console.log("[Lock] Document exists:", snapshot.exists());
        if (snapshot.exists()) {
          const data = snapshot.data();
          console.log("[Lock] Command data:", data);
          if (data.action === "lock" && data.isActive) {
            console.log("[Lock] 🔒 Locking device...");
            setIsRemoteLocked(true);
            localStorage.setItem("isLocked", "true");
          } else if (data.action === "unlock") {
            console.log("[Lock] 🔓 Unlocking device...");
            setIsRemoteLocked(false);
            localStorage.setItem("isLocked", "false");
          }
        }
      },
      (error) => {
        console.error("[Lock] Firebase listener error:", error);
        // On error, fall back to last known state
        const wasLocked = localStorage.getItem("isLocked") === "true";
        setIsRemoteLocked(wasLocked);
      }
    );

    return () => unsubscribe();
  }, [db]);

  return isRemoteLocked;
}
