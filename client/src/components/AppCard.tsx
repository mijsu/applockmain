import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Play, Lock } from 'lucide-react';

export interface AppCardProps {
  id: string;
  name: string;
  icon: string;
  url: string;
  timeLimit: number;
  timeUsed: number;
  onOpenApp: (id: string, url: string, name: string) => void;
}

export default function AppCard({ id, name, icon, url, timeLimit, timeUsed, onOpenApp }: AppCardProps) {
  const [currentTimeUsed, setCurrentTimeUsed] = useState(timeUsed);
  const remainingMinutes = Math.max(0, timeLimit - currentTimeUsed);
  const progress = (currentTimeUsed / timeLimit) * 100;
  const isLocked = currentTimeUsed >= timeLimit;
  
  const getProgressColor = () => {
    if (progress >= 100) return 'bg-destructive';
    if (progress >= 75) return 'bg-warning';
    return 'bg-success';
  };

  const getCardBorderClass = () => {
    if (isLocked) return 'border-destructive';
    if (remainingMinutes <= 15) return 'border-warning';
    return 'border-card-border';
  };

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const storedTime = localStorage.getItem(`app_time_${id}_${today}`);
    if (storedTime) {
      setCurrentTimeUsed(Number(storedTime));
    }
  }, [id]);

  const handleOpenApp = () => {
    if (!isLocked) {
      onOpenApp(id, url, name);
    }
  };

  return (
    <Card 
      className={`p-6 flex flex-col items-center gap-4 transition-all ${getCardBorderClass()} border-2 ${isLocked ? 'opacity-60 grayscale' : 'hover-elevate active-elevate-2'}`}
      data-testid={`card-app-${id}`}
    >
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-4xl">
        {icon}
      </div>
      
      <h3 className="text-xl font-semibold text-center" data-testid={`text-app-name-${id}`}>
        {name}
      </h3>
      
      <div className="w-full space-y-2">
        <div className="flex justify-between items-center text-sm">
          <span className="text-muted-foreground">Time left</span>
          <span 
            className={`font-semibold ${isLocked ? 'text-destructive' : remainingMinutes <= 15 ? 'text-warning' : 'text-success'}`}
            data-testid={`text-time-remaining-${id}`}
          >
            {remainingMinutes} min
          </span>
        </div>
        
        <Progress 
          value={progress} 
          className={`h-3 ${getProgressColor()}`}
          data-testid={`progress-time-${id}`}
        />
      </div>

      <Button
        onClick={handleOpenApp}
        disabled={isLocked}
        className="w-full"
        size="lg"
        data-testid={`button-open-app-${id}`}
      >
        {isLocked ? (
          <>
            <Lock className="w-4 h-4 mr-2" />
            Time's Up
          </>
        ) : (
          <>
            <Play className="w-4 h-4 mr-2" />
            Open App
          </>
        )}
      </Button>
    </Card>
  );
}
