import { useState, useEffect } from 'react';

interface YouTubeEmbedProps {
  apiKey: string;
}

interface Video {
  id: {
    videoId: string;
  };
  snippet: {
    title: string;
    thumbnails: {
      default: {
        url: string;
      };
    };
  };
}

export default function YouTubeEmbed({ apiKey }: YouTubeEmbedProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);

  useEffect(() => {
    // Fetch trending videos for kids
    fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=10&q=kids educational&type=video&videoCategoryId=1&safeSearch=strict&key=${apiKey}`)
      .then(response => response.json())
      .then(data => {
        if (data.items) {
          setVideos(data.items);
          if (data.items.length > 0) {
            setSelectedVideo(data.items[0].id.videoId);
          }
        }
      })
      .catch(error => console.error('Error fetching videos:', error));
  }, [apiKey]);

  return (
    <div className="grid grid-cols-[1fr_300px] h-full">
      {/* Main video player */}
      <div className="h-full">
        {selectedVideo && (
          <iframe
            src={`https://www.youtube.com/embed/${selectedVideo}?autoplay=0`}
            className="w-full h-full"
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>

      {/* Video list */}
      <div className="overflow-y-auto p-4 bg-background border-l">
        {videos.map((video) => (
          <div
            key={video.id.videoId}
            className={`flex gap-2 p-2 cursor-pointer hover:bg-accent rounded-lg mb-2 ${
              selectedVideo === video.id.videoId ? 'bg-accent' : ''
            }`}
            onClick={() => setSelectedVideo(video.id.videoId)}
          >
            <img
              src={video.snippet.thumbnails.default.url}
              alt={video.snippet.title}
              className="w-32 h-20 object-cover rounded"
            />
            <p className="text-sm">{video.snippet.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}