import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { setupTikTokProxy } from "./tiktok-proxy";

const UsageLogSchema = z.object({
  appId: z.string(),
  childUid: z.string(),
  date: z.string(),
  minutesUsed: z.number().int().min(0)
});

export function registerRoutes(app: Express): Server {
  // Setup proxies
  setupTikTokProxy(app);

  // Get all apps
  app.get("/api/apps", async (_req, res) => {
    try {
      const apps = await storage.getApps();
      console.log('Sending apps:', apps);
      res.json(apps || []);
    } catch (error) {
      console.error("Error fetching apps:", error);
      res.status(500).json({ message: "Failed to fetch apps" });
    }
  });

  // Get specific app
  app.get("/api/apps/:id", (req, res) => {
    const app = storage.getApp(req.params.id);
    if (!app) {
      return res.status(404).json({ message: "App not found" });
    }
    res.json(app);
  });

  // Save usage log
  app.post("/api/usage", (req, res) => {
    try {
      const data = UsageLogSchema.parse(req.body);
      const log = storage.saveUsageLog(data.appId, data.childUid, data.date, data.minutesUsed);
      res.json(log);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get usage log for specific app and date
  app.get("/api/usage/:appId/:childUid/:date", (req, res) => {
    const log = storage.getUsageLog(req.params.appId, req.params.childUid, req.params.date);
    if (!log) {
      return res.status(404).json({ message: "Usage log not found" });
    }
    res.json(log);
  });

  const httpServer = createServer(app);
  return httpServer;
}