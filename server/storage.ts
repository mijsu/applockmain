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
  childUid: string;
  date: string;
  minutesUsed: number;
}

import { db } from '../client/src/lib/firebase';
import { collection, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';

class Storage {
  private apps: Map<string, App> = new Map();
  private usageLogs: Map<string, UsageLog> = new Map();
  private initialized = false;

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

  async getApps(): Promise<App[]> {
    // First try Firebase
    try {
      const appsCollection = collection(db, 'apps');
      const snapshot = await getDocs(appsCollection);
      
      if (!snapshot.empty) {
        return snapshot.docs.map(doc => doc.data() as App);
      }
    } catch (error) {
      console.error('Failed to fetch apps from Firebase:', error);
    }

    // Fallback to in-memory apps
    if (!this.initialized) {
      this.seedApps();
      this.initialized = true;
    }
    return Array.from(this.apps.values());
  }

  getApp(id: string): App | undefined {
    return this.apps.get(id);
  }

  saveUsageLog(appId: string, childUid: string, date: string, minutesUsed: number): UsageLog {
    const logId = `${childUid}_${appId}_${date}`;
    const log: UsageLog = {
      id: logId,
      appId,
      childUid,
      date,
      minutesUsed
    };
    this.usageLogs.set(logId, log);
    return log;
  }

  getUsageLog(appId: string, childUid: string, date: string): UsageLog | undefined {
    const logId = `${childUid}_${appId}_${date}`;
    return this.usageLogs.get(logId);
  }
}

export const storage = new Storage();