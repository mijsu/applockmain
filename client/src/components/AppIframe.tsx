
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveUsageLog } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import LockOverlay from "./LockOverlay";
import YouTubeApp from "./YouTubeApp";

interface AppIframeProps {
  app: {
    id: string;
    name: string;
    icon: string;
    url: string;
    timeLimit: number;
  };
  initialMinutesUsed: number;
  onClose: () => void;
  onUsageUpdate: (minutes: number) => void;
}

export default function AppIframe({ app, initialMinutesUsed, onClose, onUsageUpdate }: AppIframeProps) {
  const [minutesUsed, setMinutesUsed] = useState(initialMinutesUsed);
  const [isLocked, setIsLocked] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Check if already locked
    if (minutesUsed >= app.timeLimit) {
      setIsLocked(true);
      return;
    }

    // Start timer - increment every minute
    intervalRef.current = setInterval(async () => {
      setMinutesUsed(prev => {
        const newMinutes = prev + 1;
        
        // Save to localStorage immediately
        const today = new Date().toISOString().split('T')[0];
        const storageKey = `usage_${app.id}_${today}`;
        localStorage.setItem(storageKey, newMinutes.toString());
        
        // Sync to Firebase and backend
        saveUsageLog(app.id, today, newMinutes).catch(err => {
          console.error("Failed to sync usage:", err);
        });

        // Also sync to backend API
        fetch('/api/usage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appId: app.id,
            date: today,
            minutesUsed: newMinutes
          })
        }).catch(err => {
          console.error("Failed to sync to backend:", err);
        });

        // Update parent component
        onUsageUpdate(newMinutes);

        // Check if time limit reached
        if (newMinutes >= app.timeLimit) {
          setIsLocked(true);
          toast({
            title: "Time's up!",
            description: `You've reached your ${app.timeLimit} minute limit for ${app.name}.`,
            variant: "destructive"
          });
        }

        return newMinutes;
      });
    }, 60000); // 60 seconds = 1 minute

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [app.id, app.name, app.timeLimit, minutesUsed, onUsageUpdate, toast]);

  const handleClose = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    onClose();
  };

  if (isLocked) {
    return <LockOverlay appName={app.name} onClose={handleClose} />;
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
      {app.id === 'youtube' ? (
        <div className="h-[calc(100vh-73px)]">
          <YouTubeApp apiKey="AIzaSyD6NWZz70uqYhlyxSLNXvhushSjwu0C4ew" />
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
  );
}
