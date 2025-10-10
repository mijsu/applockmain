import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';

export interface DashboardHeaderProps {
  childName: string;
  avatarUrl?: string;
  totalDailyMinutes: number;
  minutesUsed: number;
}

export default function DashboardHeader({ childName, avatarUrl, totalDailyMinutes, minutesUsed }: DashboardHeaderProps) {
  const [isDark, setIsDark] = useState(false);
  const remainingMinutes = Math.max(0, totalDailyMinutes - minutesUsed);
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);
  }, []);

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    document.documentElement.classList.toggle('dark', newIsDark);
    localStorage.setItem('theme', newIsDark ? 'dark' : 'light');
  };

  const initials = childName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-background border-b px-6 py-4 shadow-sm" data-testid="header-dashboard">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10" data-testid="avatar-child">
            <AvatarImage src={avatarUrl} alt={childName} />
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold text-lg" data-testid="text-child-name">
              {childName}
            </h2>
            <p className="text-sm text-muted-foreground">{date}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-center hidden sm:block">
            <p className="text-sm text-muted-foreground">Daily Time Left</p>
            <p className="text-2xl font-bold text-primary" data-testid="text-daily-time-remaining">
              {remainingMinutes} min
            </p>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            data-testid="button-theme-toggle"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
