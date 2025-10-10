import { Trophy, CheckCircle } from 'lucide-react';

export interface EmptyStateProps {
  type?: 'completed' | 'no-apps';
}

export default function EmptyState({ type = 'completed' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6" data-testid="empty-state">
      <div className="w-24 h-24 rounded-full bg-success/10 flex items-center justify-center mb-6">
        {type === 'completed' ? (
          <Trophy className="w-12 h-12 text-success" />
        ) : (
          <CheckCircle className="w-12 h-12 text-success" />
        )}
      </div>
      
      <h2 className="text-2xl font-bold mb-2" data-testid="text-empty-title">
        {type === 'completed' ? "All Set for Today!" : "No Apps Available"}
      </h2>
      
      <p className="text-muted-foreground text-center max-w-md" data-testid="text-empty-message">
        {type === 'completed' 
          ? "You've used all your screen time. Great job staying within your limits!"
          : "There are no apps available right now. Check back later!"}
      </p>
    </div>
  );
}
