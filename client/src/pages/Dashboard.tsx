import { useState, useEffect } from 'react';
import DashboardHeader from '@/components/DashboardHeader';
import AppCard from '@/components/AppCard';
import AppIframe from '@/components/AppIframe';
import LockOverlay from '@/components/LockOverlay';
import EmptyState from '@/components/EmptyState';

interface App {
  id: string;
  name: string;
  icon: string;
  url: string;
  timeLimit: number;
}

export default function Dashboard() {
  const [apps] = useState<App[]>([
    { id: 'youtube', name: 'YouTube', icon: '📺', url: 'https://www.youtube.com', timeLimit: 60 },
    { id: 'games', name: 'Fun Games', icon: '🎮', url: 'https://www.example.com/games', timeLimit: 45 },
    { id: 'drawing', name: 'Drawing', icon: '🎨', url: 'https://www.example.com/draw', timeLimit: 30 },
    { id: 'music', name: 'Music', icon: '🎵', url: 'https://www.example.com/music', timeLimit: 90 },
  ]);

  const [openApp, setOpenApp] = useState<{ id: string; url: string; name: string } | null>(null);
  const [showLock, setShowLock] = useState(false);
  const [appTimeUsed, setAppTimeUsed] = useState<Record<string, number>>({});

  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    }

    const loadedTimes: Record<string, number> = {};
    apps.forEach(app => {
      const storedTime = localStorage.getItem(`app_time_${app.id}`);
      loadedTimes[app.id] = storedTime ? Number(storedTime) : 0;
    });
    setAppTimeUsed(loadedTimes);
  }, [apps]);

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
