import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { initDb, getAlert, getTokens, deleteTokens } from "./db/index.js";
import { TwitchEventSub } from "./twitch/eventsub.js";
import { getAuthUrl, exchangeCode, createAuthProvider } from "./twitch/auth.js";
import apiRouter from "./routes/api.js";
import type { AlertEvent } from "./types/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || "3000", 10);
const CLIENT_ID = process.env.TWITCH_CLIENT_ID || "";
const CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET || "";
const REDIRECT_URI = `http://localhost:${PORT}/api/auth/callback`;

// Init database
initDb();

// Express app
const app = express();
app.use(express.json());

// Static files
app.use("/media", express.static(path.resolve(__dirname, "../media")));
app.use("/overlay", express.static(path.resolve(__dirname, "../overlay")));

// API routes
app.use("/api", apiRouter);

// Dashboard
const dashboardDir = path.resolve(__dirname, "../dashboard/dist");
app.use("/dashboard", express.static(dashboardDir));
app.get("/dashboard/{*path}", (_req, res) => {
  res.sendFile(path.join(dashboardDir, "index.html"));
});

// HTTP + WebSocket server
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

const clients = new Set<WebSocket>();

wss.on("connection", (ws) => {
  clients.add(ws);
  console.log(`[ws] client connected (${clients.size} total)`);
  ws.on("close", () => clients.delete(ws));
});

function broadcast(event: AlertEvent): void {
  const alertConfig = getAlert(event.type);
  if (!alertConfig?.enabled) return;

  const payload = JSON.stringify({ event, config: alertConfig });

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// Twitch EventSub
const twitch = new TwitchEventSub(broadcast);

async function connectTwitch(): Promise<void> {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    console.warn("[twitch] Set TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET in .env");
    return;
  }

  const authProvider = createAuthProvider(CLIENT_ID, CLIENT_SECRET);
  if (!authProvider) {
    console.log("[twitch] No stored tokens — connect via dashboard");
    return;
  }

  const tokens = getTokens();
  if (!tokens) return;

  await twitch.connect(authProvider, tokens.userId);
  console.log(`[twitch] Connected as ${tokens.username}`);
}

// --- Auth routes ---

app.get("/api/auth/status", (_req, res) => {
  const tokens = getTokens();
  if (tokens) {
    res.json({ connected: true, username: tokens.username, userId: tokens.userId });
  } else {
    res.json({ connected: false });
  }
});

app.get("/api/auth/login", (_req, res) => {
  if (!CLIENT_ID) {
    res.status(500).json({ error: "TWITCH_CLIENT_ID not configured" });
    return;
  }
  const url = getAuthUrl(CLIENT_ID, REDIRECT_URI);
  res.redirect(url);
});

app.get("/api/auth/callback", async (req, res) => {
  const code = req.query.code as string;
  if (!code) {
    res.status(400).send("Missing code parameter");
    return;
  }

  try {
    const tokens = await exchangeCode(CLIENT_ID, CLIENT_SECRET, code, REDIRECT_URI);
    console.log(`[twitch] Authenticated as ${tokens.username} (${tokens.userId})`);

    // Connect EventSub with new tokens
    const authProvider = createAuthProvider(CLIENT_ID, CLIENT_SECRET);
    if (authProvider) {
      await twitch.connect(authProvider, tokens.userId);
    }

    res.redirect("/dashboard/");
  } catch (err) {
    console.error("[twitch] Auth failed:", err);
    res.status(500).send("Authentication failed. Check server logs.");
  }
});

app.post("/api/auth/disconnect", (_req, res) => {
  twitch.disconnect();
  deleteTokens();
  res.json({ disconnected: true });
});

// Test endpoint
app.post("/api/test/:eventType", (req, res) => {
  const event: AlertEvent = {
    type: req.params.eventType as AlertEvent["type"],
    username: "TestUser",
    message: "Test alert!",
    amount: 100,
  };
  broadcast(event);
  res.json({ sent: true, event });
});

// Start
server.listen(PORT, () => {
  console.log(`[server] running on http://localhost:${PORT}`);
  console.log(`[server] dashboard: http://localhost:${PORT}/dashboard/`);
  console.log(`[server] overlay: http://localhost:${PORT}/overlay/alert.html`);
});

connectTwitch().catch((err) => {
  console.error("[twitch] Auto-connect failed:", err);
});
