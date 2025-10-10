
import { useEffect, useState } from "react";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";

export function useRemoteLock() {
  const [isRemoteLocked, setIsRemoteLocked] = useState(false);
  const db = getFirestore();

  useEffect(() => {
    const childUid = localStorage.getItem("childUid");
    if (!childUid) return;

    const commandRef = doc(db, "commands", childUid);
    
    const unsubscribe = onSnapshot(commandRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.action === "lock" && data.isActive) {
          setIsRemoteLocked(true);
        } else if (data.action === "unlock") {
          setIsRemoteLocked(false);
        }
      }
    });

    return () => unsubscribe();
  }, [db]);

  return isRemoteLocked;
}
