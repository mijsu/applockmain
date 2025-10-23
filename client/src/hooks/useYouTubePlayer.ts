import { useEffect, useRef, useState, useCallback } from 'react';

declare global {
  interface Window {
    YT: {
      Player: new (
        elementId: string,
        config: {
          videoId?: string;
          playerVars?: {
            autoplay?: number;
            controls?: number;
            modestbranding?: number;
            rel?: number;
            playsinline?: number;
          };
          events?: {
            onReady?: (event: any) => void;
            onStateChange?: (event: any) => void;
            onError?: (event: any) => void;
          };
        }
      ) => any;
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

export function useYouTubePlayer(apiKey: string) {
  const playerRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [pendingVideoId, setPendingVideoId] = useState<string | null>(null);

  useEffect(() => {
    // Initialize the player
    const initPlayer = () => {
      if (!window.YT || !window.YT.Player) {
        setTimeout(initPlayer, 100);
        return;
      }

      playerRef.current = new window.YT.Player('youtube-player', {
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1
        },
        events: {
          onReady: (event: any) => {
            console.log('YouTube player is ready');
            setIsReady(true);
            if (pendingVideoId) {
              event.target.cueVideoById(pendingVideoId);
              setPendingVideoId(null);
            }
          },
          onError: (event: any) => {
            console.error('YouTube player error:', event);
          }
        }
      });
    };

    // Check if the YouTube iframe API is ready
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      window.onYouTubeIframeAPIReady = initPlayer;
    } else {
      initPlayer();
    }

    // Cleanup
    return () => {
      if (playerRef.current?.destroy) {
        playerRef.current.destroy();
      }
    };
  }, [apiKey, pendingVideoId]);

  const loadVideo = useCallback((videoId: string) => {
    if (!isReady) {
      setPendingVideoId(videoId);
      return;
    }
    
    if (playerRef.current?.cueVideoById) {
      playerRef.current.cueVideoById(videoId);
    }
  }, [isReady]);

  const pauseVideo = useCallback(() => {
    if (isReady && playerRef.current?.pauseVideo) {
      playerRef.current.pauseVideo();
    }
  }, [isReady]);

  const playVideo = useCallback(() => {
    if (isReady && playerRef.current?.playVideo) {
      playerRef.current.playVideo();
    }
  }, [isReady]);

  return {
    player: playerRef.current,
    isReady,
    loadVideo,
    pauseVideo,
    playVideo
  };
}