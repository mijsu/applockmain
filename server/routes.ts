import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUsageLogSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/apps", async (req, res) => {
    try {
      const apps = await storage.getApps();
      res.json(apps);
    } catch (error) {
      console.error("Error fetching apps:", error);
      res.status(500).json({ error: "Failed to fetch apps" });
    }
  });

  app.get("/api/apps/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const app = await storage.getApp(id);
      
      if (!app) {
        return res.status(404).json({ error: "App not found" });
      }
      
      res.json(app);
    } catch (error) {
      console.error("Error fetching app:", error);
      res.status(500).json({ error: "Failed to fetch app" });
    }
  });

  app.post("/api/usage", async (req, res) => {
    try {
      const validationResult = insertUsageLogSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Validation failed", 
          details: validationResult.error.errors 
        });
      }
      
      const usageLog = await storage.saveUsageLog(validationResult.data);
      res.json(usageLog);
    } catch (error) {
      console.error("Error saving usage log:", error);
      res.status(500).json({ error: "Failed to save usage log" });
    }
  });

  app.get("/api/usage/:appId/:date", async (req, res) => {
    try {
      const { appId, date } = req.params;
      const usageLog = await storage.getUsageLog(appId, date);
      
      if (!usageLog) {
        return res.json({});
      }
      
      res.json(usageLog);
    } catch (error) {
      console.error("Error fetching usage log:", error);
      res.status(500).json({ error: "Failed to fetch usage log" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
