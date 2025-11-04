import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppCardProps {
  app: {
    id: string;
    name: string;
    icon: React.ReactNode | string;
    timeLimit: number;
  };
  minutesUsed: number;
  onOpen: () => void;
}

export default function AppCard({ app, minutesUsed, onOpen }: AppCardProps) {
  if (!app) return null;

  // Store app name for analytics
  localStorage.setItem(`app_${app.id}_name`, app.name);

  const remainingMinutes = Math.max(0, app.timeLimit - minutesUsed);
  const percentageUsed = (minutesUsed / app.timeLimit) * 100;
  const isLocked = remainingMinutes === 0;

  // Color states: green (>15min), amber (5-15min), red (0-5min)
  const getTimeColor = () => {
    if (remainingMinutes > 15) return "text-green-600 dark:text-green-400";
    if (remainingMinutes > 5) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const getBorderColor = () => {
    if (isLocked) return "border-gray-400 dark:border-gray-600";
    if (remainingMinutes > 15) return "border-green-200 dark:border-green-900";
    if (remainingMinutes > 5) return "border-amber-200 dark:border-amber-900";
    return "border-red-200 dark:border-red-900";
  };

  const getProgressColor = () => {
    if (remainingMinutes > 15) return "bg-green-500";
    if (remainingMinutes > 5) return "bg-amber-500";
    return "bg-red-500";
  };

  const youtubeIcon = (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M23.498 6.186a2.998 2.998 0 0 0-2.11-2.12C19.26 3.333 12 3.333 12 3.333s-7.26 0-9.387.733A2.998 2.998 0 0 0 .502 6.186C0 8.333 0 12 0 12s0 3.667.502 5.814a2.998 2.998 0 0 0 2.11 2.12C4.74 20.667 12 20.667 12 20.667s7.26 0 9.387-.733a2.998 2.998 0 0 0 2.11-2.12C24 15.667 24 12 24 12s0-3.667-.502-5.814z" fill="#FF0000"/>
      <path d="M9.545 15.568l6.364-3.568-6.364-3.568v7.136z" fill="#fff"/>
    </svg>
  );

  const iconToRender = app.id === 'youtube' ? youtubeIcon : app.icon;

  return (
    <Card className={cn(
      "transition-all duration-300 hover:shadow-lg max-w-full",
      getBorderColor(),
      isLocked && "opacity-60 grayscale"
    )}>
      <div className="p-4 flex items-center gap-4">
        <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800">
          {iconToRender}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold truncate">{app.name}</h3>
            {isLocked && <Lock className="h-4 w-4 text-gray-500 flex-shrink-0" />}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Clock className="h-3.5 w-3.5 text-gray-500" />
            <span className={cn("text-sm", getTimeColor())}>{remainingMinutes} min left</span>
          </div>
        </div>
        <div className="flex-shrink-0 ml-2">
          <Button
            onClick={onOpen}
            disabled={isLocked}
            size="sm"
            className="whitespace-nowrap px-4"
            variant={isLocked ? "outline" : "default"}
          >
            {isLocked ? "Locked" : "Open"}
          </Button>
        </div>
      </div>
      <div className="px-4 pb-4 pt-0">
        <Progress
          value={percentageUsed}
          className="h-1.5"
          indicatorClassName={getProgressColor()}
        />
      </div>
    </Card>
  );
}