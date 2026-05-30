import type { AlertConfig, EventType } from "./types";

const BASE = "/api";

export async function fetchAlerts(): Promise<AlertConfig[]> {
  const res = await fetch(`${BASE}/alerts`);
  return res.json();
}

export async function updateAlert(
  eventType: EventType,
  updates: Partial<AlertConfig>
): Promise<AlertConfig> {
  const res = await fetch(`${BASE}/alerts/${eventType}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function uploadMedia(file: File): Promise<string> {
  const res = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: { "X-Filename": file.name },
    body: file,
  });
  const data = await res.json();
  return data.path;
}

export async function testAlert(eventType: EventType): Promise<void> {
  await fetch(`${BASE}/test/${eventType}`, { method: "POST" });
}

export interface AuthStatus {
  connected: boolean;
  username?: string;
  userId?: string;
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await fetch(`${BASE}/auth/status`);
  return res.json();
}

export async function disconnectTwitch(): Promise<void> {
  await fetch(`${BASE}/auth/disconnect`, { method: "POST" });
}
