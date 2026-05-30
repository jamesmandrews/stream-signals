export interface AlertConfig {
  id: number;
  eventType: EventType;
  imagePath: string;
  soundPath: string;
  durationMs: number;
  volume: number;
  enabled: boolean;
}

export type EventType =
  | "follow"
  | "subscribe"
  | "gift_sub"
  | "raid"
  | "cheer";

export interface AlertEvent {
  type: EventType;
  username: string;
  message?: string;
  amount?: number;
}

export interface TwitchTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userId: string;
  username: string;
}
