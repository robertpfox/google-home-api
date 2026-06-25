import express from "express";
import cors from "cors";
import { config } from "../config.js";
import { apiRouter } from "./routes.js";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({
      name: "google-home-api",
      version: "1.0.0",
      home: config.googleHomeName,
      docs: {
        health: "GET /api/health",
        sync: "POST /api/sync",
        devices: "GET /api/devices",
        automations: "GET /api/automations",
        commands: "POST /api/commands",
      },
      auth: "Send x-api-key header on all /api/* requests",
    });
  });

  app.use("/api", apiRouter);
  return app;
}
