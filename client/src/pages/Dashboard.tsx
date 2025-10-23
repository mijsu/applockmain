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
  icon: string;
  url: string;
  timeLimit: number;
}

// Fallback apps data
const FALLBACK_APPS: App[] = [
  {
    id: "youtube",
    name: "YouTube",
    icon: "📺",
    url: "https://www.youtube.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf",
    timeLimit: 60,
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
  const today = new Date().toISOString().split('T')[0];
  const isRemoteLocked = useRemoteLock();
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
    cacheTime: 3600000, // 1 hour
    queryFn: async () => {
      console.log('[Dashboard] Starting apps fetch...');
      
      try {
        // First try local storage
        const cachedApps = localStorage.getItem('cachedApps');
        if (cachedApps) {
          try {
            const parsed = JSON.parse(cachedApps);
            console.log('[Dashboard] Using cached apps:', parsed);
            return parsed as App[];
          } catch (e) {
            console.warn('[Dashboard] Failed to parse cached apps:', e);
          }
        }

        // Then try Firebase
        try {
          console.log('[Dashboard] Trying Firebase...');
          const appsCollection = collection(db, 'apps');
          const snapshot = await getDocs(appsCollection);
          
          if (!snapshot.empty) {
            const firebaseApps = snapshot.docs.map(doc => doc.data() as App);
            console.log('[Dashboard] Got apps from Firebase:', firebaseApps);
            localStorage.setItem('cachedApps', JSON.stringify(firebaseApps));
            return firebaseApps;
          }
        } catch (firebaseError) {
          console.warn('[Dashboard] Firebase fetch failed:', firebaseError);
        }

        // Then try API
        try {
          const baseUrl = 'http://localhost:5000';
          console.log('[Dashboard] Trying API:', baseUrl);
          const response = await fetch(`${baseUrl}/api/apps`);
          console.log('[Dashboard] API response status:', response.status);
          
          if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
          }
          
          const apiApps = await response.json();
          console.log('[Dashboard] Got apps from API:', apiApps);
          localStorage.setItem('cachedApps', JSON.stringify(apiApps));
          return apiApps;
        } catch (apiError) {
          console.warn('[Dashboard] API fetch failed:', apiError);
        }

        // Finally, use fallback data
        console.log('[Dashboard] Using fallback apps data');
        localStorage.setItem('cachedApps', JSON.stringify(FALLBACK_APPS));
        return FALLBACK_APPS;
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
      const usage: Record<string, number> = {};

      for (const app of apps) {
        // First try localStorage
        const storageKey = `usage_${app.id}_${today}`;
        const stored = localStorage.getItem(storageKey);

        if (stored) {
          usage[app.id] = parseInt(stored, 10);
        } else {
          // Try Firebase/backend
          try {
            const firebaseUsage = await getUsageLog(app.id, today);
            if (firebaseUsage) {
              usage[app.id] = firebaseUsage.minutesUsed;
              localStorage.setItem(storageKey, firebaseUsage.minutesUsed.toString());
            } else {
              usage[app.id] = 0;
            }
          } catch (err) {
            console.error(`Failed to load usage for ${app.id}:`, err);
            usage[app.id] = 0;
          }
        }
      }

      setUsageData(usage);
    };

    loadUsageData();
  }, [apps, today]);

  const handleOpenApp = (app: App) => {
    setSelectedApp(app);
  };

  const handleCloseApp = () => {
    setSelectedApp(null);
  };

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

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="container py-8 px-4">
        {!apps || apps.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {apps.filter(app => app && app.id && app.name && app.timeLimit).map((app) => (
              <AppCard
                key={app.id}
                app={app}
                minutesUsed={usageData[app.id] || 0}
                onOpen={() => handleOpenApp(app)}
              />
            ))}
          </div>
        )}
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
        />
      )}
    </div>
  );
}