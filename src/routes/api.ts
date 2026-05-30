import { Router } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAlerts, getAlert, updateAlert } from "../db/index.js";
import type { EventType } from "../types/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_DIR = path.resolve(__dirname, "../../media");

const router = Router();

router.get("/alerts", (_req, res) => {
  res.json(getAlerts());
});

router.get("/alerts/:eventType", (req, res) => {
  const alert = getAlert(req.params.eventType as EventType);
  if (!alert) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(alert);
});

router.patch("/alerts/:eventType", (req, res) => {
  const eventType = req.params.eventType as EventType;
  updateAlert(eventType, req.body);
  res.json(getAlert(eventType));
});

router.post("/upload", async (req, res) => {
  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", async () => {
    const filename = (req.headers["x-filename"] as string) || `upload-${Date.now()}`;
    const sanitized = path.basename(filename);
    const dest = path.join(MEDIA_DIR, sanitized);
    await fs.writeFile(dest, Buffer.concat(chunks));
    res.json({ path: `/media/${sanitized}` });
  });
});

export default router;
