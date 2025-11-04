import { useEffect, useRef, useState, useCallback } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveUsageLog, db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { useRemoteLock } from "@/hooks/useRemoteLock";
import { doc, onSnapshot, DocumentSnapshot, getDoc } from "firebase/firestore";
import LockOverlay from "./LockOverlay";
import YouTubeApp from "./YouTubeApp";
import TikTokEmbed from "./TikTokEmbed";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";

interface AppIframeProps {
  app: {
    id: string;
    name: string;
    icon: React.ReactNode | string;
    url?: string;
    timeLimit: number;
  };
  initialMinutesUsed: number;
  onClose: () => void;
  onUsageUpdate: (minutes: number) => void;
}

export default function AppIframe({ app, initialMinutesUsed, onClose, onUsageUpdate }: AppIframeProps) {
  const childUid = localStorage.getItem('childUid');
  const { toast } = useToast();
  const { isLocked: isRemoteLocked } = useRemoteLock();
  const { loadVideo, pauseVideo } = useYouTubePlayer("AIzaSyD6NWZz70uqYhlyxSLNXvhushSjwu0C4ew");

  // Refs for stable values
  const appRef = useRef(app);
  const todayRef = useRef(new Date().toISOString().split('T')[0]);
  const lastUpdateRef = useRef(Date.now());
  const isTimerRunningRef = useRef(false);
  const lastMinutesRef = useRef(initialMinutesUsed);

  // State
  const [minutesUsed, setMinutesUsed] = useState(initialMinutesUsed);
  const [isLocked, setIsLocked] = useState(false);
  const [isTimeLimitReached, setIsTimeLimitReached] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update app ref when app changes and listen for limit updates
  useEffect(() => {
    appRef.current = app;
    
    // Set up real-time listener for app limits
    if (!childUid) return;
    
    const childDocRef = doc(db, "children", childUid);
    console.log(`[AppIframe] Setting up limits listener for ${app.id}`);
    
    const unsubscribe = onSnapshot(childDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const appLimits = data.appLimits || {};
        // Only update if there's a specific limit set
        if (app.id in appLimits) {
          const timeLimit = appLimits[app.id];
          console.log(`[AppIframe] Received updated limit for ${app.id}:`, timeLimit);
          appRef.current = { ...app, timeLimit };
          
          // Check time limit immediately
          if (timeLimit > 0 && minutesUsed >= timeLimit) {
            console.log(`[AppIframe] Time limit reached after limit update`);
            setIsTimeLimitReached(true);
            setIsLocked(true);
          }
        }
      }
    });
    
    return () => unsubscribe();
  }, [app, childUid, minutesUsed]);

  // Stable time update function that prevents rapid re-renders and checks time limit
  const updateTime = useCallback((newMinutes: number) => {
    setMinutesUsed(prev => {
      if (Math.abs(prev - newMinutes) <= 0.1) return prev;
      
      // Check time limit immediately when updating time
      const timeLimit = Number(appRef.current.timeLimit);
      if (timeLimit > 0 && newMinutes >= timeLimit) {
        console.log(`[Timer] Time limit (${timeLimit} minutes) reached at ${newMinutes} minutes`);
        setIsTimeLimitReached(true);
        setIsLocked(true);

        // Ensure we don't exceed the time limit
        return timeLimit;
      }
      
      return newMinutes;
    });
  }, []);

  // Effect to sync with Firestore
  useEffect(() => {
    if (!childUid) return;

    const logId = `${appRef.current.id}_${todayRef.current}`;
    console.log("[Firestore] Setting up sync for:", logId);

    // Get child's app limits
    const childDocRef = doc(db, "children", childUid);
    const usageDocRef = doc(db, `children/${childUid}/usage`, logId);
    let retryCount = 0;
    const MAX_RETRIES = 3;
    
    const setupSync = async () => {
      try {
        setIsSyncing(true);
        
        // Get app limits first
        const childDoc = await getDoc(childDocRef);
        if (childDoc.exists()) {
          const data = childDoc.data();
          const appLimits = data.appLimits || {};
          const timeLimit = appLimits[appRef.current.id] ?? appRef.current.timeLimit;
          console.log(`[Timer] App time limit for ${appRef.current.id}:`, timeLimit);
          appRef.current = { ...appRef.current, timeLimit };
        }

        // Get usage data
        const snapshot = await getDoc(usageDocRef);
        if (snapshot.exists()) {
          const data = snapshot.data();
          const remoteMinutes = data?.minutesUsed ?? 0;
          console.log("[Firestore] Initial data:", { remoteMinutes, timeLimit: appRef.current.timeLimit });
          updateTime(remoteMinutes);
          
          // Check time limit immediately
          if (appRef.current.timeLimit > 0 && remoteMinutes >= appRef.current.timeLimit) {
            console.log("[Firestore] Time limit reached from initial sync");
            setIsTimeLimitReached(true);
            setIsLocked(true);
          }
        }
        setIsSyncing(false);
      } catch (error) {
        console.error("[Firestore] Error during initial sync:", error);
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          console.log(`[Firestore] Retrying sync (${retryCount}/${MAX_RETRIES})...`);
          if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
          syncTimeoutRef.current = setTimeout(setupSync, 1000 * retryCount);
        }
      }
    };

    setupSync();

    // Real-time updates
    const unsubscribe = onSnapshot(usageDocRef, 
      (snapshot: DocumentSnapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const remoteMinutes = data?.minutesUsed ?? 0;
          console.log("[Firestore] Remote update:", { remoteMinutes, timeLimit: appRef.current.timeLimit });
          updateTime(remoteMinutes);

          // Check time limit
          if (appRef.current.timeLimit > 0 && remoteMinutes >= appRef.current.timeLimit) {
            console.log("[Firestore] Time limit reached from remote update");
            setIsTimeLimitReached(true);
            setIsLocked(true);
          }
        }
      },
      (error) => {
        console.error("[Firestore] Snapshot error:", error);
        if (retryCount < MAX_RETRIES) {
          retryCount++;
          console.log(`[Firestore] Retrying connection (${retryCount}/${MAX_RETRIES})...`);
        }
      }
    );

    return () => {
      unsubscribe();
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }
    };
  }, [childUid, updateTime]);

  // Effect for timer
  useEffect(() => {
    if (!childUid || isLocked || isRemoteLocked || isTimeLimitReached || isTimerRunningRef.current) {
      console.log("[Timer] Not starting timer:", { 
        isLocked, 
        isRemoteLocked, 
        isTimeLimitReached,
        isTimerRunning: isTimerRunningRef.current 
      });
      return;
    }

    console.log("[Timer] Starting timer with minutes:", minutesUsed);
    lastUpdateRef.current = Date.now();
    lastMinutesRef.current = minutesUsed;
    isTimerRunningRef.current = true;

    // Check time limit immediately
    const timeLimit = Number(appRef.current.timeLimit);
    if (timeLimit > 0) {
      console.log(`[Timer] Checking time limit: ${minutesUsed}/${timeLimit} minutes`);
      if (minutesUsed >= timeLimit) {
        console.log("[Timer] Time limit reached immediately");
        setIsTimeLimitReached(true);
        setIsLocked(true);
        isTimerRunningRef.current = false;

        // Save final state immediately
        saveUsageLog(appRef.current.id, todayRef.current, timeLimit)
          .catch(error => console.error("[Timer] Failed to save final usage:", error));

        onUsageUpdate(timeLimit);
        return;
      }
    }

    const timer = setInterval(() => {
      const now = Date.now();
      const minutesElapsed = (now - lastUpdateRef.current) / 60000;
      const currentMinutes = lastMinutesRef.current;
      
      // Update every 30 seconds
      if (minutesElapsed >= 0.5) {
        const newMinutes = currentMinutes + minutesElapsed;
        console.log("[Timer] Updating time:", { 
          currentMinutes, 
          minutesElapsed, 
          newMinutes,
          timeLimit: appRef.current.timeLimit
        });

        lastUpdateRef.current = now;
        lastMinutesRef.current = newMinutes;

        // Save to Firestore and update state
        const flooredMinutes = Math.floor(newMinutes);
        if (flooredMinutes > Math.floor(currentMinutes)) {
          console.log(`[Timer] Saving progress: ${flooredMinutes} minutes used`);
          
          // Check if we'll hit the time limit with this update
          if (appRef.current.timeLimit > 0 && flooredMinutes >= appRef.current.timeLimit) {
            console.log(`[Timer] Time limit (${appRef.current.timeLimit} minutes) reached at ${flooredMinutes} minutes`);
            setIsTimeLimitReached(true);
            setIsLocked(true);
            
            // Save exactly the time limit
            saveUsageLog(appRef.current.id, todayRef.current, appRef.current.timeLimit)
              .catch(error => console.error("[Timer] Failed to save final usage:", error));
            
            onUsageUpdate(appRef.current.timeLimit);
            updateTime(appRef.current.timeLimit);
            
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            isTimerRunningRef.current = false;
          } else {
            // Normal update if time limit not reached
            saveUsageLog(appRef.current.id, todayRef.current, flooredMinutes)
              .catch(error => console.error("[Timer] Failed to save usage:", error));
            
            onUsageUpdate(flooredMinutes);
            updateTime(newMinutes);
          }
        } else {
          // Just update the local state for partial minutes
          updateTime(newMinutes);
        }
      }
    }, 5000); // Check every 5 seconds

    intervalRef.current = timer;
    
    return () => {
      console.log("[Timer] Cleaning up timer");
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // Save final state
      const finalMinutes = Math.floor(lastMinutesRef.current);
      if (finalMinutes > 0 && finalMinutes > Math.floor(minutesUsed)) {
        console.log("[Timer] Saving final state:", finalMinutes);
        saveUsageLog(appRef.current.id, todayRef.current, finalMinutes)
          .catch(error => console.error("[Timer] Failed to save final usage:", error));
      }
      isTimerRunningRef.current = false;
    };
  }, [childUid, isLocked, isRemoteLocked, isTimeLimitReached, minutesUsed, onUsageUpdate, updateTime]);

  // Effect to handle time limit reached
  useEffect(() => {
    if (isTimeLimitReached) {
      console.log("[Timer] Time limit reached, locking app");
      setIsLocked(true);
      
      if (videoId) {
        pauseVideo();
        setVideoId(null);
      }

      // Save final state to Firestore
      saveUsageLog(appRef.current.id, todayRef.current, appRef.current.timeLimit)
        .catch(error => console.error("[Timer] Failed to save final usage:", error));

      toast({
        title: "Time's up!",
        description: `You've reached your ${appRef.current.timeLimit} minute limit for ${appRef.current.name}.`,
        variant: "destructive"
      });
    }
  }, [isTimeLimitReached, videoId, pauseVideo, toast]);

  // Handle app closing
  const handleClose = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (videoId) {
      pauseVideo();
      setVideoId(null);
    }
    
    onClose();
  }, [onClose, videoId, pauseVideo]);

  // For native apps, show a loading screen
  if (['roblox', 'minecraft', 'fortnite', 'amongus', 'pokemon', 'tiktok-app'].includes(app.id)) {
    return (
      <div className="fixed inset-0 z-50 bg-background">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{app.icon}</span>
            <h2 className="text-xl font-semibold">{app.name}</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="h-6 w-6" />
          </Button>
        </div>
        <div className="h-[calc(100vh-73px)] flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="text-lg">Launching {app.name}...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{app.icon}</span>
          <h2 className="text-xl font-semibold">{app.name}</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={handleClose}>
          <X className="h-6 w-6" />
        </Button>
      </div>

      {/* Lock Overlay */}
      {(isLocked || isRemoteLocked) && (
        <div className="fixed inset-0 z-[100]">
          <LockOverlay 
            appName={app.name} 
            onClose={handleClose} 
            isParentLock={isRemoteLocked}
            reason={isRemoteLocked ? 'parent_lock' : 'time_limit'}
          />
        </div>
      )}

      {/* App Content */}
      <div className={isLocked || isRemoteLocked ? 'invisible' : ''}>
        {app.id === 'youtube' ? (
          <div className="h-[calc(100vh-73px)]">
            <YouTubeApp 
              apiKey="AIzaSyD6NWZz70uqYhlyxSLNXvhushSjwu0C4ew" 
              onVideoSelect={(id) => {
                if (!isLocked && !isRemoteLocked && id) {
                  loadVideo(id);
                  setVideoId(id);
                }
              }}
              activeVideo={videoId} 
              clearVideo={() => {
                pauseVideo();
                setVideoId(null);
              }}
            />
          </div>
        ) : app.id === 'tiktok' ? (
          <div className="h-[calc(100vh-73px)] relative overflow-hidden bg-white">
            <TikTokEmbed />
          </div>
        ) : (
          <iframe
            src={app.url}
            className="w-full h-[calc(100vh-73px)]"
            title={app.name}
            sandbox="allow-scripts allow-popups allow-forms allow-same-origin allow-presentation allow-modals"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}