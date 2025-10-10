import { useState } from 'react';
import AppIframe from '../AppIframe';
import { Button } from '@/components/ui/button';

export default function AppIframeExample() {
  const [showIframe, setShowIframe] = useState(false);

  if (!showIframe) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Button onClick={() => setShowIframe(true)}>
          Open App Iframe Example
        </Button>
      </div>
    );
  }

  return (
    <AppIframe
      appId="youtube"
      appName="YouTube"
      appUrl="https://www.youtube.com"
      onClose={() => setShowIframe(false)}
      onTimeUp={() => alert('Time is up!')}
      timeLimit={60}
      initialTimeUsed={45}
    />
  );
}
