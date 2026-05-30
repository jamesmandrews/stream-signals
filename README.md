# Stream Signals

Self-hosted stream alert system. Replaces cloud-based services like StreamElements with a local Docker container. Connects to Twitch via EventSub WebSocket, serves overlay browser sources for OBS, and provides a web dashboard to configure alerts.

## Architecture

```
Twitch EventSub WSS ←── Backend (Node/Express) ──→ WebSocket Server
                              │                          │
                              ├── REST API               ├── OBS Browser Sources
                              ├── SQLite DB              │   (one per alert type)
                              └── Media file server      │
                                                         │
                        Dashboard (React) ←──────────────┘
```

- **Backend**: Connects outbound to Twitch EventSub WebSocket — no public URL, HTTPS, or port forwarding needed
- **Overlay**: Separate browser source URLs per alert type for independent sizing/positioning in OBS
- **Dashboard**: Web UI to configure alerts, upload media, connect Twitch account
- **Storage**: SQLite for config and tokens, filesystem for media files

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- A [Twitch Developer Application](https://dev.twitch.tv/console/apps)
- Node.js 22+ (only needed for local development without Docker)

## Twitch App Setup

1. Go to [dev.twitch.tv/console](https://dev.twitch.tv/console) and create a new application
2. Set the **OAuth Redirect URL** to `http://localhost:3000/api/auth/callback`
   - If using a custom port, replace `3000` with your port
3. Note your **Client ID** and generate a **Client Secret**

## Installation

### Docker (recommended)

```bash
git clone git@github.com:jamesmandrews/stream-signals.git
cd stream-signals

# Configure environment
cp .env.example .env
# Edit .env and add your Twitch Client ID and Client Secret

# Build and run
docker compose up --build
```

### Local Development

```bash
git clone git@github.com:jamesmandrews/stream-signals.git
cd stream-signals

# Configure environment
cp .env.example .env
# Edit .env and add your Twitch Client ID and Client Secret

# Install backend dependencies
npm install

# Install dashboard dependencies
cd dashboard
npm install
cd ..
```

## Running

### Docker

```bash
# Start
docker compose up -d

# View logs
docker compose logs -f

# Stop
docker compose down

# Rebuild after changes
docker compose up --build
```

### Local Development

Run two terminals:

**Terminal 1 — Backend:**
```bash
npm run dev
```

**Terminal 2 — Dashboard (with hot reload):**
```bash
cd dashboard
npm run dev
```

- Backend runs on `http://localhost:3000`
- Dashboard dev server runs on `http://localhost:5173/dashboard/` (proxies API calls to backend)

## Usage

### 1. Connect Twitch

1. Open the dashboard at `http://localhost:3000/dashboard/`
2. Click **Connect Twitch**
3. Authorize the application on Twitch
4. You'll be redirected back to the dashboard showing your connected account

Tokens are stored in SQLite and automatically refresh — no need to re-authenticate unless you disconnect.

### 2. Configure Alerts

Each alert type has its own card in the dashboard:

| Alert Type | Trigger |
|-----------|---------|
| Follow | Someone follows your channel |
| Subscribe | Someone subscribes (excludes gift subs) |
| Gift Sub | Someone gifts subscriptions |
| Raid | Another channel raids yours |
| Cheer | Someone cheers with bits |

For each alert you can:
- **Upload an image/GIF** — displayed when the alert triggers
- **Upload a sound** — played when the alert triggers
- **Set duration** — how long the alert stays visible (1-15 seconds)
- **Set volume** — audio volume (0-100%)
- **Enable/disable** — toggle the alert on or off
- **Test** — trigger a fake alert to preview it

### 3. Add Browser Sources in OBS

Each alert type has its own URL shown on its card in the dashboard. Add each as a separate **Browser Source** in OBS:

```
http://localhost:3000/overlay/alert.html?type=follow
http://localhost:3000/overlay/alert.html?type=subscribe
http://localhost:3000/overlay/alert.html?type=gift_sub
http://localhost:3000/overlay/alert.html?type=raid
http://localhost:3000/overlay/alert.html?type=cheer
```

This lets you size and position each alert independently in your OBS scene.

**Recommended Browser Source settings:**
- Width: 400-800 (depends on your image size)
- Height: 400-600
- Shutdown source when not visible: **checked**
- Refresh browser when scene becomes active: **checked**

### 4. Test Alerts

Use the **Test Alert** button on each card in the dashboard, or via API:

```bash
curl -X POST http://localhost:3000/api/test/follow
curl -X POST http://localhost:3000/api/test/subscribe
curl -X POST http://localhost:3000/api/test/raid
```

## Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `TWITCH_CLIENT_ID` | Yes | Your Twitch application Client ID |
| `TWITCH_CLIENT_SECRET` | Yes | Your Twitch application Client Secret |
| `PORT` | No | Server port (default: `3000`) |

### Data Persistence

| Path | Purpose |
|------|---------|
| `data/` | SQLite database (alert config, Twitch tokens) |
| `media/` | Uploaded images, GIFs, and sounds |

Both directories are mounted as Docker volumes and persist across container restarts.

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/alerts` | List all alert configurations |
| `GET` | `/api/alerts/:eventType` | Get single alert config |
| `PATCH` | `/api/alerts/:eventType` | Update alert config |
| `POST` | `/api/upload` | Upload media file (set `X-Filename` header) |
| `POST` | `/api/test/:eventType` | Trigger a test alert |
| `GET` | `/api/auth/status` | Check Twitch connection status |
| `GET` | `/api/auth/login` | Start Twitch OAuth flow |
| `POST` | `/api/auth/disconnect` | Disconnect Twitch and clear tokens |

## Project Structure

```
streams/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── package.json
├── tsconfig.json
├── src/
│   ├── server.ts              # Express + WebSocket server
│   ├── db/index.ts            # SQLite database (alerts + tokens)
│   ├── routes/api.ts          # REST API routes
│   ├── twitch/
│   │   ├── auth.ts            # OAuth flow + token refresh
│   │   └── eventsub.ts        # Twitch EventSub WebSocket client
│   └── types/index.ts         # Shared TypeScript types
├── overlay/
│   └── alert.html             # OBS browser source overlay
├── dashboard/                 # React config UI (Vite)
│   └── src/
│       ├── App.tsx
│       ├── AlertCard.tsx
│       ├── TwitchStatus.tsx
│       ├── api.ts
│       └── types.ts
├── data/                      # SQLite DB (gitignored)
└── media/                     # Uploaded media (gitignored)
```
