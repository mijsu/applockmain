import { useEffect, useRef, useState } from 'react';

export default function TikTokApp() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Handle messages from iframe
    const handleMessage = (event: MessageEvent) => {
      if (event.data === 'tiktokReady') {
        setIsLoading(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="w-full h-full bg-black relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-white"></div>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src="/tiktok/foryou"
        className="w-full h-full"
        sandbox="allow-scripts allow-forms allow-popups allow-same-origin allow-presentation"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      />
    </div>
  );
}