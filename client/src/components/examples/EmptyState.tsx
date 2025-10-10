import EmptyState from '../EmptyState';

export default function EmptyStateExample() {
  return (
    <div className="space-y-8">
      <EmptyState type="completed" />
      <div className="border-t" />
      <EmptyState type="no-apps" />
    </div>
  );
}
