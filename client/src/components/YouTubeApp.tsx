import { useState, useEffect } from 'react';

interface YouTubeAppProps {
  apiKey: string;
  onVideoSelect?: (videoId: string | null) => void;
  activeVideo?: string | null;
  clearVideo?: () => void;
}

export default function YouTubeApp({ apiKey, onVideoSelect, activeVideo, clearVideo }: YouTubeAppProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [videos, setVideos] = useState<any[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'home' | 'trending' | 'search'>('home');

  useEffect(() => {
    fetchTrendingVideos();
  }, []);

  const fetchTrendingVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=24&regionCode=US&videoCategoryId=1&key=${apiKey}`
      );
      const data = await response.json();
      setVideos(data.items || []);
      setView('trending');
    } catch (error) {
      console.error('Error fetching trending videos:', error);
    }
    setLoading(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=24&q=${searchQuery}&type=video&key=${apiKey}`
      );
      const data = await response.json();
      setVideos(data.items || []);
      setView('search');
    } catch (error) {
      console.error('Error searching videos:', error);
    }
    setLoading(false);
  };

  // Use activeVideo prop if provided, otherwise use local state
  const videoToShow = activeVideo !== undefined ? activeVideo : selectedVideo;
  
  // Handle video selection
  const handleVideoSelect = (videoId: string) => {
    if (onVideoSelect) {
      onVideoSelect(videoId);
    } else {
      setSelectedVideo(videoId);
    }
  };

  // Handle video close
  const handleCloseVideo = () => {
    if (clearVideo) {
      clearVideo();
    } else {
      setSelectedVideo(null);
    }
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground">
      {/* YouTube-like header */}
      <div className="flex items-center gap-4 p-4 border-b">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 90 20" className="h-5">
            <path
              d="M27.9727 3.12324C27.6435 1.89323 26.6768 0.926623 25.4468 0.597366C23.2197 2.24288e-07 14.285 0 14.285 0C14.285 0 5.35042 2.24288e-07 3.12323 0.597366C1.89323 0.926623 0.926623 1.89323 0.597366 3.12324C2.24288e-07 5.35042 0 10 0 10C0 10 2.24288e-07 14.6496 0.597366 16.8768C0.926623 18.1068 1.89323 19.0734 3.12323 19.4026C5.35042 20 14.285 20 14.285 20C14.285 20 23.2197 20 25.4468 19.4026C26.6768 19.0734 27.6435 18.1068 27.9727 16.8768C28.5701 14.6496 28.5701 10 28.5701 10C28.5701 10 28.5677 5.35042 27.9727 3.12324Z"
              fill="#FF0000"
            />
            <path d="M11.4253 14.2854L18.8477 10.0004L11.4253 5.71533V14.2854Z" fill="white" />
          </svg>
          <span className="text-lg font-semibold">YouTube</span>
        </div>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
          <div className="flex">
            <input
              type="search"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border rounded-l focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100 placeholder:text-gray-500"
            />
            <button
              type="submit"
              className="px-6 py-2 bg-gray-100 border border-l-0 rounded-r hover:bg-gray-200"
            >
              🔍
            </button>
          </div>
        </form>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
          {videos.map((video) => (
            <div
              key={video.id?.videoId || video.id}
              className="cursor-pointer hover:bg-accent rounded-lg overflow-hidden"
              onClick={() => handleVideoSelect(video.id?.videoId || video.id)}
            >
              <img
                src={video.snippet?.thumbnails?.medium?.url}
                alt={video.snippet?.title}
                className="w-full aspect-video object-cover"
              />
              <div className="p-2">
                <h3 className="font-semibold line-clamp-2">{video.snippet?.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{video.snippet?.channelTitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Video player modal */}
      {videoToShow && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="w-full max-w-5xl bg-background p-4 rounded-lg">
            <div className="flex justify-end mb-2">
              <button
                onClick={handleCloseVideo}
                className="p-2 hover:bg-accent rounded-full"
              >
                ✕
              </button>
            </div>
            <div className="aspect-video">
              <iframe
                src={`https://www.youtube.com/embed/${videoToShow}?autoplay=1`}
                className="w-full h-full"
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}