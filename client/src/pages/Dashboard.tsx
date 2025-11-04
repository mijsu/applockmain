import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { collection, doc, onSnapshot, getDocs } from "firebase/firestore";
import DashboardHeader from "@/components/DashboardHeader";
import AppCard from "@/components/AppCard";
import AppIframe from "@/components/AppIframe";
import EmptyState from "@/components/EmptyState";
import LockOverlay from "@/components/LockOverlay";
import { Loader2 } from "lucide-react";
import { getUsageLog } from "@/lib/firebase";
import { useRemoteLock } from "@/hooks/useRemoteLock";
import { db } from "@/lib/firebase";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";

console.log("Checking Firebase connection...");
const debugCollection = collection(db, "debug");
const debugDoc = doc(debugCollection, "test");
const unsubDebug = onSnapshot(debugDoc,
  () => console.log("Firebase connected successfully"),
  (error) => console.error("Firebase connection error:", error)
);

interface App {
  id: string;
  name: string;
  icon: React.ReactNode | string;
  url?: string;
  timeLimit: number;
}

// Fallback apps data
const FALLBACK_APPS: App[] = [
  {
    id: "youtube",
    name: "YouTube",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M23.498 6.186a2.998 2.998 0 0 0-2.11-2.12C19.26 3.333 12 3.333 12 3.333s-7.26 0-9.387.733A2.998 2.998 0 0 0 .502 6.186C0 8.333 0 12 0 12s0 3.667.502 5.814a2.998 2.998 0 0 0 2.11 2.12C4.74 20.667 12 20.667 12 20.667s7.26 0 9.387-.733a2.998 2.998 0 0 0 2.11-2.12C24 15.667 24 12 24 12s0-3.667-.502-5.814z" fill="#FF0000"/>
        <path d="M9.545 15.568l6.364-3.568-6.364-3.568v7.136z" fill="#fff"/>
      </svg>
    ),
    url: "https://www.youtube.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf",
    timeLimit: 60,
  },
  {
    id: "roblox",
    name: "Roblox",
    icon: "🎮",
    url: "roblox://",
    timeLimit: 45,
  },
  {
    id: "games",
    name: "Fun Games",
    icon: "🎮",
    url: "https://www.crazygames.com",
    timeLimit: 45,
  },
  {
    id: "drawing",
    name: "Drawing",
    icon: "🎨",
    url: "https://www.tuxpaint.org/",
    timeLimit: 30,
  }
];

export default function Dashboard() {
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  const [usageData, setUsageData] = useState<Record<string, number>>({});
  const [appLimits, setAppLimits] = useState<Record<string, number>>({});
  const today = new Date().toISOString().split('T')[0];
  const { isLocked: isRemoteLocked } = useRemoteLock();
  console.log('[Dashboard] Initial remote lock status:', isRemoteLocked);

  // Log when remote lock status changes
  useEffect(() => {
    console.log('[Dashboard] Remote lock status changed:', isRemoteLocked);
  }, [isRemoteLocked]);

  // Fetch apps from backend
  const { data: apps, isLoading, error } = useQuery<App[]>({
    queryKey: ['apps'],
    retry: 2,
    staleTime: 300000, // 5 minutes
    gcTime: 3600000, // 1 hour
    queryFn: async () => {
      // Default apps list including popular games
      const defaultApps: App[] = [
        {
          id: "roblox",
          name: "Roblox",
          icon: (
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/f/f2/Roblox_%282025%29_%28App_Icon%29.svg" 
              width="28" 
              height="28" 
              alt="Roblox"
              style={{ borderRadius: '6px' }}
            />
          ),
          url: "roblox://",
          timeLimit: 60
        },
        {
          id: "minecraft",
          name: "Minecraft",
          icon: (
            <img 
              src="https://cdn.freebiesupply.com/logos/large/2x/minecraft-1-logo-png-transparent.png"
              width="28" 
              height="28" 
              alt="Minecraft"
              style={{ borderRadius: '6px', objectFit: 'contain', background: '#1C1C1C' }}
            />
          ),
          url: "minecraft://",
          timeLimit: 60
        },
        {
          id: "fortnite",
          name: "Fortnite",
          icon: (
            <img 
              src="https://cdn2.unrealengine.com/12br-delay-social-news-header-02-1920x1080-119208936.jpg"
              width="28" 
              height="28" 
              alt="Fortnite"
              style={{ borderRadius: '6px', objectFit: 'cover', objectPosition: 'center 20%' }}
            />
          ),
          url: "com.epicgames.fortnite://",
          timeLimit: 60
        },
        {
          id: "amongus",
          name: "Among Us",
          icon: (
            <img 
              src="https://preview.redd.it/w0lmb8i7odo51.png?width=640&crop=smart&auto=webp&s=82a5726a72b8f635114261681e066f0db26d5751"
              width="28" 
              height="28" 
              alt="Among Us"
              style={{ borderRadius: '6px', objectFit: 'contain' }}
            />
          ),
          url: "amongus://",
          timeLimit: 45
        },
        {
          id: "pokemon",
          name: "Pokémon GO",
          icon: (
            <img 
              src="https://upload.wikimedia.org/wikipedia/en/thumb/0/0f/Pokemon_Go.svg/1200px-Pokemon_Go.svg.png"
              width="28" 
              height="28" 
              alt="Pokemon GO"
              style={{ borderRadius: '6px', objectFit: 'contain' }}
            />
          ),
          url: "pokemongo://",
          timeLimit: 45
        },
        {
          id: "youtube",
          name: "YouTube",
          icon: (
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M23.498 6.186a2.998 2.998 0 0 0-2.11-2.12C19.26 3.333 12 3.333 12 3.333s-7.26 0-9.387.733A2.998 2.998 0 0 0 .502 6.186C0 8.333 0 12 0 12s0 3.667.502 5.814a2.998 2.998 0 0 0 2.11 2.12C4.74 20.667 12 20.667 12 20.667s7.26 0 9.387-.733a2.998 2.998 0 0 0 2.11-2.12C24 15.667 24 12 24 12s0-3.667-.502-5.814z" fill="#FF0000"/>
              <path d="M9.545 15.568l6.364-3.568-6.364-3.568v7.136z" fill="#fff"/>
            </svg>
          ),
          url: "https://www.youtube.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf",
          timeLimit: 60
        },
        {
          id: "tiktok",
          name: "TikTok Kids",
          icon: (
            <img 
              src="https://upload.wikimedia.org/wikipedia/en/thumb/a/a9/TikTok_logo.svg/1024px-TikTok_logo.svg.png"
              width="28" 
              height="28" 
              alt="TikTok"
              style={{ borderRadius: '6px', objectFit: 'contain', background: '#fff' }}
            />
          ),
          url: "tiktok://",
          timeLimit: 30
        },
        {
          id: "drawing",
          name: "Drawing",
          icon: "🎨",
          url: "https://www.tuxpaint.org/",
          timeLimit: 30
        }
      ];
      console.log('[Dashboard] Starting apps fetch...');
      
      try {
        // Get additional apps from Firebase if available
        try {
          console.log('[Dashboard] Trying Firebase...');
          const appsCollection = collection(db, 'apps');
          const snapshot = await getDocs(appsCollection);
          
          if (!snapshot.empty) {
            const firebaseApps = snapshot.docs.map(doc => doc.data() as App);
            // Combine Firebase apps with default apps, removing duplicates by id
            const combinedApps = [...defaultApps, ...firebaseApps.filter(app => 
              !defaultApps.find(defaultApp => defaultApp.id === app.id)
            )];

            // Load app limits
            const cachedLimits = localStorage.getItem('appLimits');
            let limits: Record<string, number> = {};
            if (cachedLimits) {
              try {
                limits = JSON.parse(cachedLimits);
                console.log('[Dashboard] Loaded cached app limits:', limits);
              } catch (e) {
                console.error('Failed to parse cached app limits:', e);
              }
            }

            // Apply limits to apps
            const appsWithLimits = combinedApps.map(app => ({
              ...app,
              timeLimit: limits[app.id] ?? app.timeLimit
            }));

            return appsWithLimits;
          }
        } catch (firebaseError) {
          console.warn('[Dashboard] Firebase fetch failed:', firebaseError);
        }

        // Return default apps if Firebase fails
        return defaultApps;
      } catch (err) {
        console.error('[Dashboard] All fetching methods failed:', err);
        return FALLBACK_APPS;
      }
    }
  });

  // Load usage data from localStorage and Firebase
  useEffect(() => {
    if (!apps) return;

    const loadUsageData = async () => {
      // Clear any stale usage data from previous days
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('usage_') && key.includes(yesterdayStr)) {
          localStorage.removeItem(key);
        }
      });

      const usage: Record<string, number> = {};

      for (const app of apps) {
        const storageKey = `usage_${app.id}_${today}`;
        let minutes = 0;

        try {
          // Always try to get the latest data from Firebase first
          const firebaseUsage = await getUsageLog(app.id, today);
          if (firebaseUsage) {
            minutes = firebaseUsage.minutesUsed;
            localStorage.setItem(storageKey, minutes.toString());
          } else {
            // If no Firebase data, try localStorage
            const stored = localStorage.getItem(storageKey);
            if (stored) {
              minutes = parseInt(stored, 10);
            }
          }
        } catch (err) {
          console.error(`Failed to load usage for ${app.id}:`, err);
          // Try localStorage as fallback
          const stored = localStorage.getItem(storageKey);
          if (stored) {
            minutes = parseInt(stored, 10);
          }
        }

        usage[app.id] = minutes;
      }

      setUsageData(usage);
    };

    loadUsageData();
  }, [apps, today]);

  // Listen to child profile for appLimits (if paired)
  useEffect(() => {
    const childUid = localStorage.getItem('childUid');
    if (!childUid) return;

    const childRef = doc(db, 'children', childUid);
    console.log('[Dashboard] Setting up app limits listener for child:', childUid);
    
    const unsub = onSnapshot(childRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as any;
      if (data.appLimits) {
        console.log('[Dashboard] Received app limits update:', data.appLimits);
        setAppLimits(data.appLimits);
        
        // Store limits in localStorage for persistence
        localStorage.setItem('appLimits', JSON.stringify(data.appLimits));
      }
    }, (err) => {
      console.error('Failed to listen for child appLimits:', err);
    });

    // Load cached limits on mount
    const cachedLimits = localStorage.getItem('appLimits');
    if (cachedLimits) {
      try {
        const limits = JSON.parse(cachedLimits);
        setAppLimits(limits);
      } catch (e) {
        console.error('Failed to parse cached app limits:', e);
      }
    }

    return () => unsub();
  }, []);

  const handleOpenApp = async (app: App) => {
    // Ensure we have the latest usage data before opening the app
    const storageKey = `usage_${app.id}_${today}`;
    const storedUsage = localStorage.getItem(storageKey);
    
    if (!storedUsage) {
      try {
        const firebaseUsage = await getUsageLog(app.id, today);
        if (firebaseUsage) {
          setUsageData(prev => ({
            ...prev,
            [app.id]: firebaseUsage.minutesUsed
          }));
        }
      } catch (err) {
        console.error(`Failed to load latest usage for ${app.id}:`, err);
      }
    }
    
    setSelectedApp(app);
  };

  const handleCloseApp = () => {
    setSelectedApp(null);
  };

  // Force reload apps (clear cache)
  useEffect(() => {
    localStorage.removeItem('cachedApps');
  }, []);

  const handleUsageUpdate = (appId: string, minutes: number) => {
    setUsageData(prev => ({
      ...prev,
      [appId]: minutes
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    console.error('[Dashboard] Query error:', error);
    // Don't show error UI if we have apps data
    if (!apps || apps.length === 0) {
      return (
        <div className="min-h-screen">
          <DashboardHeader />
          <div className="container py-8">
            <EmptyState
              title="Error loading apps"
              description="There was a problem loading your apps. Using offline data."
            />
          </div>
        </div>
      );
    }
  }

  const totalTime = Object.values(usageData).reduce((sum, m) => sum + (m || 0), 0);
  let mostUsedAppName = 'None';
  if (apps && Object.keys(usageData).length > 0) {
    const maxId = Object.keys(usageData).reduce((a, b) => (usageData[a] > usageData[b] ? a : b));
    const found = apps.find(x => x.id === maxId);
    mostUsedAppName = found ? found.name : maxId;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-purple-900">
      <DashboardHeader />

      <main className="container py-8 px-4">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* header cards removed per request */}

          {/* App grid */}
        {!apps || apps.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-3 max-w-lg mx-auto w-full px-4">
            {apps.filter(app => app && app.id && app.name).map((app) => {
              const youtubeIcon = (
                <svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M23.498 6.186a2.998 2.998 0 0 0-2.11-2.12C19.26 3.333 12 3.333 12 3.333s-7.26 0-9.387.733A2.998 2.998 0 0 0 .502 6.186C0 8.333 0 12 0 12s0 3.667.502 5.814a2.998 2.998 0 0 0 2.11 2.12C4.74 20.667 12 20.667 12 20.667s7.26 0 9.387-.733a2.998 2.998 0 0 0 2.11-2.12C24 15.667 24 12 24 12s0-3.667-.502-5.814z" fill="#FF0000"/>
                  <path d="M9.545 15.568l6.364-3.568-6.364-3.568v7.136z" fill="#fff"/>
                </svg>
              );

              const iconNode = app.id === 'youtube'
                ? youtubeIcon
                : (typeof app.icon === 'string' ? <span>{app.icon}</span> : app.icon);

              // Determine the time limit - prioritize custom limits over defaults
              const customLimit = app.id in appLimits;
              const effectiveTimeLimit = customLimit ? appLimits[app.id] : (app.timeLimit ?? 0);
              console.log(`[Dashboard] Time limit for ${app.id}:`, { 
                customLimit, 
                effectiveTimeLimit, 
                defaultLimit: app.timeLimit 
              });
              
              return (
                <AppCard
                  key={app.id}
                  app={{
                    ...app,
                    icon: iconNode,
                    timeLimit: effectiveTimeLimit
                  }}
                  minutesUsed={usageData[app.id] || 0}
                  onOpen={() => handleOpenApp({
                    ...app,
                    timeLimit: effectiveTimeLimit
                  })}
                />
              );
            })}
          </div>
        )}
        </div>
      </main>

      {selectedApp && (
        <AppIframe
          app={selectedApp}
          initialMinutesUsed={usageData[selectedApp.id] || 0}
          onClose={handleCloseApp}
          onUsageUpdate={(minutes) => handleUsageUpdate(selectedApp.id, minutes)}
        />
      )}

      {isRemoteLocked && (
        <LockOverlay
          appName="Device"
          onClose={() => {}} // No-op since parent needs to unlock
          isParentLock={true}
        />
      )}
    </div>
  );
}