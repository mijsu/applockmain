import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppCardProps {
  app: {
    id: string;
    name: string;
    icon: string;
    timeLimit: number;
  };
  minutesUsed: number;
  onOpen: () => void;
}

export default function AppCard({ app, minutesUsed, onOpen }: AppCardProps) {
  if (!app) return null;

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

  return (
    <Card className={cn(
      "transition-all duration-300 hover:shadow-lg",
      getBorderColor(),
      isLocked && "opacity-60 grayscale"
    )}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <span className="text-3xl">{app.icon}</span>
          <span className="flex-1">{app.name}</span>
          {isLocked && <Lock className="h-5 w-5 text-gray-500" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Time remaining</span>
            <span className={cn("font-semibold flex items-center gap-1", getTimeColor())}>
              <Clock className="h-4 w-4" />
              {remainingMinutes} min
            </span>
          </div>
          <Progress 
            value={percentageUsed} 
            className="h-2"
            indicatorClassName={getProgressColor()}
          />
        </div>

        <Button 
          onClick={onOpen} 
          disabled={isLocked}
          className="w-full"
          size="lg"
        >
          {isLocked ? "Locked" : "Open App"}
        </Button>
      </CardContent>
    </Card>
  );
}