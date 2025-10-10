import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardHeader from "@/components/DashboardHeader";
import AppCard from "@/components/AppCard";
import AppIframe from "@/components/AppIframe";
import EmptyState from "@/components/EmptyState";
import LockOverlay from "@/components/LockOverlay";
import { Loader2 } from "lucide-react";
import { getUsageLog } from "@/lib/firebase";
import { useRemoteLock } from "@/hooks/useRemoteLock";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, query, where, getDocs } from "firebase/firestore";

interface App {
  id: string;
  name: string;
  icon: string;
  url: string;
  timeLimit: number;
}

// Import the functions you need from the SDKs you need
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzXldTPEWBAwW7gbiyA-_34uXwirs2Ifw",
  authDomain: "test123-3a081.firebaseapp.com",
  projectId: "test123-3a081",
  storageBucket: "test123-3a081.firebasestorage.app",
  messagingSenderId: "530748822212",
  appId: "1:530748822212:web:2e43b68ffbdc96b8a1ef91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);


export default function Dashboard() {
  const [selectedApp, setSelectedApp] = useState<App | null>(null);
  const [usageData, setUsageData] = useState<Record<string, number>>({});
  const today = new Date().toISOString().split('T')[0];
  const isRemoteLocked = useRemoteLock();

  // Fetch apps from backend
  const { data: apps, isLoading, error } = useQuery<App[]>({
    queryKey: ['/api/apps'],
    queryFn: async () => {
      const response = await fetch('/api/apps');
      if (!response.ok) throw new Error('Failed to fetch apps');
      return response.json();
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
            // Assuming getUsageLog queries Firestore
            const firebaseUsage = await getUsageLog(db, app.id, today);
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
    return (
      <div className="min-h-screen">
        <DashboardHeader />
        <div className="container py-8">
          <EmptyState
            title="Error loading apps"
            description="There was a problem loading your apps. Please try again later."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="container py-8 px-4">
        {!apps || apps.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {apps.filter(app => app && app.id).map((app) => (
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
          title="Device Locked by Parent"
          message="This device has been locked remotely. Please contact your parent to unlock."
        />
      )}
    </div>
  );
}