import { useEffect, useRef, useState } from 'react';

export default function TikTokEmbed() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe) {
      iframe.onload = () => {
        setIsLoading(false);
        
        // Try to inject mobile viewport meta tag
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
          if (iframeDoc) {
            const meta = iframeDoc.createElement('meta');
            meta.name = 'viewport';
            meta.content = 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover';
            iframeDoc.head.appendChild(meta);
          }
        } catch (e) {
          console.log('Could not inject viewport meta tag');
        }
      };
    }
  }, []);

  return (
    <div className="w-full h-full relative bg-black">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src="/tiktok/foryou"
        className="w-full h-full"
        style={{
          border: 'none',
          backgroundColor: '#000'
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-modals allow-storage-access-by-user-activation"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      />
    </div>
  );
}