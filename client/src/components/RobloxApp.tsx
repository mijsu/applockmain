import { Browser } from '@capacitor/browser';
import { App } from '@capacitor/app';
import { useState } from 'react';
import { Button } from "@/components/ui/button";

export default function RobloxApp() {
  const [loading, setLoading] = useState(false);

  const openRoblox = async () => {
    setLoading(true);
    try {
      // First try to open Roblox app using deep link
      const canOpen = await App.canOpenUrl({ url: 'roblox://' });
      
      if (canOpen.value) {
        await App.openUrl({ url: 'roblox://' });
      } else {
        // If app is not installed, open Roblox in app store
        if (/(android)/i.test(navigator.userAgent)) {
          // Android - Play Store
          await Browser.open({ url: 'https://play.google.com/store/apps/details?id=com.roblox.client' });
        } else {
          // iOS - App Store
          await Browser.open({ url: 'https://apps.apple.com/us/app/roblox/id431946152' });
        }
      }
    } catch (error) {
      console.error('Error opening Roblox:', error);
      // Fallback to web version
      await Browser.open({ url: 'https://www.roblox.com/' });
    }
    setLoading(false);
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground p-4">
      <div className="flex items-center gap-4 mb-6">
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Roblox_player_icon_black.svg/1200px-Roblox_player_icon_black.svg.png"
          alt="Roblox"
          className="h-8 w-8"
        />
        <span className="text-lg font-semibold">Roblox</span>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <Button
          onClick={openRoblox}
          disabled={loading}
          className="bg-[#00A2FF] hover:bg-[#008AE6] text-white px-8 py-4 text-xl rounded-lg"
        >
          {loading ? 'Opening...' : 'Launch Roblox'}
        </Button>
      </div>
    </div>
  );
}