import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock } from 'lucide-react';
import { saveUsageLog } from '@/lib/firebase';
import { apiRequest } from '@/lib/queryClient';

export interface AppIframeProps {
  appId: string;
  appName: string;
  appUrl: string;
  onClose: () => void;
  onTimeUp: () => void;
  timeLimit: number;
  initialTimeUsed: number;
}

async function syncUsageToCloud(appId: string, date: string, minutesUsed: number) {
  try {
    await saveUsageLog(appId, date, minutesUsed);
  } catch (error) {
    console.error('Failed to sync usage to Firebase:', error);
  }

  try {
    await apiRequest('POST', '/api/usage', { appId, date, minutesUsed });
  } catch (error) {
    console.error('Failed to sync usage to backend:', error);
  }
}

export default function AppIframe({ 
  appId, 
  appName, 
  appUrl, 
  onClose, 
  onTimeUp,
  timeLimit,
  initialTimeUsed 
}: AppIframeProps) {
  const [timeUsed, setTimeUsed] = useState(initialTimeUsed);
  const remainingMinutes = Math.max(0, timeLimit - timeUsed);

  useEffect(() => {
    const currentDate = new Date().toISOString().split('T')[0];
    
    const interval = setInterval(() => {
      setTimeUsed(prev => {
        const newTime = prev + 1;
        
        localStorage.setItem(`app_time_${appId}_${currentDate}`, String(newTime));
        
        syncUsageToCloud(appId, currentDate, newTime);
        
        if (newTime >= timeLimit) {
          clearInterval(interval);
          onTimeUp();
        }
        
        return newTime;
      });
    }, 60000);

    return () => clearInterval(interval);
  }, [appId, timeLimit, onTimeUp]);

  return (
    <div className="fixed inset-0 z-30 bg-background flex flex-col" data-testid="iframe-container">
      <div className="bg-card border-b px-4 py-3 flex items-center justify-between shadow-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          data-testid="button-close-app"
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>

        <h2 className="font-semibold text-lg" data-testid="text-iframe-app-name">
          {appName}
        </h2>

        <div className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="w-4 h-4" />
          <span 
            className={remainingMinutes <= 5 ? 'text-destructive' : remainingMinutes <= 15 ? 'text-warning' : 'text-success'}
            data-testid="text-iframe-time-remaining"
          >
            {remainingMinutes} min
          </span>
        </div>
      </div>

      <div className="flex-1 relative">
        <iframe
          src={appUrl}
          title={appName}
          className="w-full h-full border-0"
          allowFullScreen
          data-testid="iframe-app"
        />
      </div>
    </div>
  );
}
