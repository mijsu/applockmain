
import { useEffect, useState, useCallback } from "react";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";

export function useRemoteLock() {
  // Initialize with the stored lock state
  const [isRemoteLocked, setIsRemoteLocked] = useState(() => {
    return localStorage.getItem("isLocked") === "true";
  });
  
  const db = getFirestore();

  // Update lock state and storage
  const updateLockState = useCallback((isLocked: boolean) => {
    console.log(`[Lock] ${isLocked ? '🔒 Locking' : '🔓 Unlocking'} device...`);
    setIsRemoteLocked(isLocked);
    localStorage.setItem("isLocked", isLocked.toString());
  }, []);

  useEffect(() => {
    const childUid = localStorage.getItem("childUid");
    if (!childUid) {
      console.warn("[Lock] No childUid found in localStorage");
      return;
    }

    console.log("[Lock] Setting up Firestore listener for commands/", childUid);
    const commandRef = doc(db, "commands", childUid);
    
    // Set up real-time listener
    const unsubscribe = onSnapshot(
      commandRef, 
      {
        next: (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            console.log("[Lock] Received command:", data);
            
            if (data.action === "lock" && data.isActive) {
              updateLockState(true);
            } else if (data.action === "unlock" || !data.isActive) {
              updateLockState(false);
            }
          }
        },
        error: (error) => {
          console.error("[Lock] Firebase listener error:", error);
          // Keep current lock state on error
          const currentLockState = localStorage.getItem("isLocked") === "true";
          setIsRemoteLocked(currentLockState);
        }
      }
    );

    // Cleanup listener on unmount
    return () => {
      console.log("[Lock] Cleaning up Firestore listener");
      unsubscribe();
    };
  }, [db, updateLockState]);

  return { isLocked: isRemoteLocked };
}
