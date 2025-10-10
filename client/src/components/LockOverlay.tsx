import { Lock } from 'lucide-react';

export interface LockOverlayProps {
  message?: string;
  subMessage?: string;
}

export default function LockOverlay({ 
  message = "Time Limit Reached", 
  subMessage = "You've used all your time for this app. Take a break and try again later!" 
}: LockOverlayProps) {
  return (
    <div 
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center"
      data-testid="overlay-lock"
    >
      <div className="text-center space-y-6 px-6 max-w-md">
        <div className="flex justify-center">
          <div className="w-24 h-24 rounded-full bg-destructive/20 flex items-center justify-center animate-pulse">
            <Lock className="w-12 h-12 text-destructive" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold text-white" data-testid="text-lock-title">
          {message}
        </h1>
        
        <p className="text-lg text-gray-300" data-testid="text-lock-message">
          {subMessage}
        </p>
      </div>
    </div>
  );
}
