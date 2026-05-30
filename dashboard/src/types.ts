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
