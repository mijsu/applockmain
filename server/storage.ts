import { type User, type InsertUser, type App, type InsertApp, type UsageLog, type InsertUsageLog } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getApps(): Promise<App[]>;
  getApp(id: string): Promise<App | undefined>;
  createApp(app: InsertApp): Promise<App>;
  getUsageLog(appId: string, date: string): Promise<UsageLog | undefined>;
  saveUsageLog(log: InsertUsageLog): Promise<UsageLog>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private apps: Map<string, App>;
  private usageLogs: Map<string, UsageLog>;

  constructor() {
    this.users = new Map();
    this.apps = new Map();
    this.usageLogs = new Map();

    const sampleApps: App[] = [
      {
        id: randomUUID(),
        name: "YouTube",
        icon: "📺",
        url: "https://www.youtube.com",
        timeLimit: 60,
      },
      {
        id: randomUUID(),
        name: "Fun Games",
        icon: "🎮",
        url: "https://www.example.com/games",
        timeLimit: 45,
      },
      {
        id: randomUUID(),
        name: "Drawing",
        icon: "🎨",
        url: "https://www.example.com/draw",
        timeLimit: 30,
      },
      {
        id: randomUUID(),
        name: "Music",
        icon: "🎵",
        url: "https://www.example.com/music",
        timeLimit: 90,
      },
    ];

    sampleApps.forEach((app) => this.apps.set(app.id, app));
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getApps(): Promise<App[]> {
    return Array.from(this.apps.values());
  }

  async getApp(id: string): Promise<App | undefined> {
    return this.apps.get(id);
  }

  async createApp(insertApp: InsertApp): Promise<App> {
    const id = randomUUID();
    const app: App = { ...insertApp, id };
    this.apps.set(id, app);
    return app;
  }

  async getUsageLog(appId: string, date: string): Promise<UsageLog | undefined> {
    const key = `${appId}-${date}`;
    return this.usageLogs.get(key);
  }

  async saveUsageLog(insertLog: InsertUsageLog): Promise<UsageLog> {
    const key = `${insertLog.appId}-${insertLog.date}`;
    const existingLog = this.usageLogs.get(key);

    if (existingLog) {
      const updatedLog: UsageLog = {
        ...existingLog,
        minutesUsed: insertLog.minutesUsed,
      };
      this.usageLogs.set(key, updatedLog);
      return updatedLog;
    } else {
      const id = randomUUID();
      const newLog: UsageLog = { ...insertLog, id };
      this.usageLogs.set(key, newLog);
      return newLog;
    }
  }
}

export const storage = new MemStorage();
