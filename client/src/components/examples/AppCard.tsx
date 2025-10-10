import AppCard from '../AppCard';

export default function AppCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      <AppCard
        id="youtube"
        name="YouTube"
        icon="📺"
        url="https://www.youtube.com"
        timeLimit={60}
        timeUsed={30}
        onOpenApp={(id, url, name) => console.log('Opening app:', id, url, name)}
      />
      <AppCard
        id="game"
        name="Fun Games"
        icon="🎮"
        url="https://www.example.com/games"
        timeLimit={45}
        timeUsed={40}
        onOpenApp={(id, url, name) => console.log('Opening app:', id, url, name)}
      />
      <AppCard
        id="locked"
        name="Drawing"
        icon="🎨"
        url="https://www.example.com/draw"
        timeLimit={30}
        timeUsed={30}
        onOpenApp={(id, url, name) => console.log('Opening app:', id, url, name)}
      />
    </div>
  );
}
