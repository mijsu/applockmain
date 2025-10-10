import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { initializeApp } from "firebase/app";

const UsageLogSchema = z.object({
  appId: z.string(),
  date: z.string(),
  minutesUsed: z.number().int().min(0)
});

// Import the functions you need from the SDKs you need
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzXldTPEWBAwW7gbiyA-_34uXwirs2Ifw",
  authDomain: "test123-3a081.firebaseapp.com",
  projectId: "test123-3a081",
  storageBucket: "test123-3a081.firebasestorage.app",
  messagingSenderId: "530748822212",
  appId: "1:530748822212:web:2e43b68ffbdc96b8a1ef91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export function registerRoutes(app: Express): Server {
  // Get all apps
  app.get("/api/apps", async (_req, res) => {
    try {
      const apps = await storage.getApps();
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
      const log = storage.saveUsageLog(data.appId, data.date, data.minutesUsed);
      res.json(log);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get usage log for specific app and date
  app.get("/api/usage/:appId/:date", (req, res) => {
    const log = storage.getUsageLog(req.params.appId, req.params.date);
    if (!log) {
      return res.status(404).json({ message: "Usage log not found" });
    }
    res.json(log);
  });

  const httpServer = createServer(app);
  return httpServer;
}