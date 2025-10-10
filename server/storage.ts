import { randomUUID } from "crypto";

// Removed: IStorage interface as it's not used by the new Storage class.
// Removed: import { type User, type InsertUser, type App, type InsertApp, type UsageLog, type InsertUsageLog } from "@shared/schema";
// As the new Storage class does not interact with User or InsertUser.

interface App {
  id: string;
  name: string;
  icon: string;
  url: string;
  timeLimit: number;
}

interface UsageLog {
  id: string;
  appId: string;
  date: string;
  minutesUsed: number;
}

class Storage {
  private apps: Map<string, App> = new Map();
  private usageLogs: Map<string, UsageLog> = new Map();

  constructor() {
    // Initialize with sample apps
    this.seedApps();
  }

  private seedApps() {
    const sampleApps: App[] = [
      {
        id: "youtube",
        name: "YouTube",
        icon: "📺",
        url: "https://www.youtube.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf",
        timeLimit: 60,
      },
      {
        id: "games",
        name: "Fun Games",
        icon: "🎮",
        url: "https://www.crazygames.com",
        timeLimit: 45,
      },
      {
        id: "drawing",
        name: "Drawing",
        icon: "🎨",
        url: "https://www.tuxpaint.org/",
        timeLimit: 30,
      },
      {
        id: "music",
        name: "Music",
        icon: "🎵",
        url: "https://www.spotify.com",
        timeLimit: 90,
      },
    ];

    sampleApps.forEach(app => {
      this.apps.set(app.id, app);
    });
  }

  getApps(): App[] {
    return Array.from(this.apps.values());
  }

  getApp(id: string): App | undefined {
    return this.apps.get(id);
  }

  saveUsageLog(appId: string, date: string, minutesUsed: number): UsageLog {
    const logId = `${appId}_${date}`;
    const log: UsageLog = {
      id: logId,
      appId,
      date,
      minutesUsed
    };
    this.usageLogs.set(logId, log);
    return log;
  }

  getUsageLog(appId: string, date: string): UsageLog | undefined {
    const logId = `${appId}_${date}`;
    return this.usageLogs.get(logId);
  }
}

export const storage = new Storage();