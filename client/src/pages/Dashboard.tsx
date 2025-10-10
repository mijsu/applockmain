import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { saveUsageLog, getUsageLog } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import type { App } from '@shared/schema';
import DashboardHeader from '@/components/DashboardHeader';
import AppCard from '@/components/AppCard';
import AppIframe from '@/components/AppIframe';
import LockOverlay from '@/components/LockOverlay';
import EmptyState from '@/components/EmptyState';

export default function Dashboard() {
  const { toast } = useToast();
  const { data: apps = [], isLoading, error } = useQuery<App[]>({
    queryKey: ['/api/apps']
  });

  const [openApp, setOpenApp] = useState<{ id: string; url: string; name: string } | null>(null);
  const [showLock, setShowLock] = useState(false);
  const [appTimeUsed, setAppTimeUsed] = useState<Record<string, number>>({});
  const prevOpenAppRef = useRef(openApp);

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const saveUsageMutation = useMutation({
    mutationFn: async (data: { appId: string; date: string; minutesUsed: number }) => {
      const res = await apiRequest('POST', '/api/usage', data);
      return res.json();
    },
    onError: (error) => {
      console.error('Failed to save usage:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save usage data. Please try again.'
      });
    }
  });

  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    }

    const loadInitialUsage = async () => {
      if (apps.length === 0) return;
      
      const today = getTodayDate();
      const loadedTimes: Record<string, number> = {};
      
      for (const app of apps) {
        const localTime = localStorage.getItem(`app_time_${app.id}_${today}`);
        
        if (localTime) {
          loadedTimes[app.id] = Number(localTime);
        } else {
          const usageLog = await getUsageLog(app.id, today);
          loadedTimes[app.id] = usageLog?.minutesUsed || 0;
        }
      }
      
      setAppTimeUsed(loadedTimes);
    };

    loadInitialUsage();
  }, [apps]);

  useEffect(() => {
    if (prevOpenAppRef.current !== null && openApp === null) {
      const syncUsage = async () => {
        const today = getTodayDate();
        const previousAppId = prevOpenAppRef.current!.id;
        const storedTime = localStorage.getItem(`app_time_${previousAppId}_${today}`);
        const minutesUsed = storedTime ? Number(storedTime) : 0;

        await saveUsageLog(previousAppId, today, minutesUsed);

        saveUsageMutation.mutate({
          appId: previousAppId,
          date: today,
          minutesUsed
        });

        setAppTimeUsed(prev => ({
          ...prev,
          [previousAppId]: minutesUsed
        }));
      };

      syncUsage();
    }

    prevOpenAppRef.current = openApp;
  }, [openApp]);

  const handleOpenApp = (id: string, url: string, name: string) => {
    setOpenApp({ id, url, name });
  };

  const handleCloseApp = () => {
    setOpenApp(null);
  };

  const handleTimeUp = () => {
    setOpenApp(null);
    setShowLock(true);
  };

  const totalDailyMinutes = 180;
  const totalMinutesUsed = Object.values(appTimeUsed).reduce((sum, time) => sum + time, 0);

  const currentApp = apps.find(app => app.id === openApp?.id);

  if (openApp && currentApp) {
    return (
      <AppIframe
        appId={openApp.id}
        appName={openApp.name}
        appUrl={openApp.url}
        onClose={handleCloseApp}
        onTimeUp={handleTimeUp}
        timeLimit={currentApp.timeLimit}
        initialTimeUsed={appTimeUsed[openApp.id] || 0}
      />
    );
  }

  if (showLock) {
    return <LockOverlay />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardHeader
          childName="Alex"
          totalDailyMinutes={totalDailyMinutes}
          minutesUsed={totalMinutesUsed}
        />
        <main className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold mb-8">My Apps</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div 
                key={i} 
                className="h-48 bg-muted animate-pulse rounded-2xl" 
                data-testid={`skeleton-app-${i}`} 
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardHeader
          childName="Alex"
          totalDailyMinutes={totalDailyMinutes}
          minutesUsed={totalMinutesUsed}
        />
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center py-12">
            <p className="text-destructive text-lg" data-testid="text-error">
              Failed to load apps. Please try again later.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const hasApps = apps.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader
        childName="Alex"
        totalDailyMinutes={totalDailyMinutes}
        minutesUsed={totalMinutesUsed}
      />

      <main className="max-w-7xl mx-auto px-6 py-8">
        {!hasApps ? (
          <EmptyState type="no-apps" />
        ) : totalMinutesUsed >= totalDailyMinutes ? (
          <EmptyState type="completed" />
        ) : (
          <>
            <h1 className="text-3xl font-bold mb-8">My Apps</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {apps.map(app => (
                <AppCard
                  key={app.id}
                  id={app.id}
                  name={app.name}
                  icon={app.icon}
                  url={app.url}
                  timeLimit={app.timeLimit}
                  timeUsed={appTimeUsed[app.id] || 0}
                  onOpenApp={handleOpenApp}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
