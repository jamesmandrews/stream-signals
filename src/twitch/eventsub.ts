import { ApiClient } from "@twurple/api";
import type { AuthProvider } from "@twurple/auth";
import { EventSubWsListener } from "@twurple/eventsub-ws";
import type { AlertEvent } from "../types/index.js";

type AlertHandler = (event: AlertEvent) => void;

export class TwitchEventSub {
  private listener: EventSubWsListener | null = null;
  private onAlert: AlertHandler;

  constructor(onAlert: AlertHandler) {
    this.onAlert = onAlert;
  }

  async connect(authProvider: AuthProvider, userId: string): Promise<void> {
    // Disconnect existing if reconnecting
    this.disconnect();

    const apiClient = new ApiClient({ authProvider });
    this.listener = new EventSubWsListener({ apiClient });

    this.listener.onChannelFollow(userId, userId, (event) => {
      this.onAlert({
        type: "follow",
        username: event.userDisplayName,
      });
    });

    this.listener.onChannelSubscription(userId, (event) => {
      if (event.isGift) return;
      this.onAlert({
        type: "subscribe",
        username: event.userDisplayName,
      });
    });

    this.listener.onChannelSubscriptionGift(userId, (event) => {
      this.onAlert({
        type: "gift_sub",
        username: event.gifterDisplayName ?? "Anonymous",
        amount: event.amount,
      });
    });

    this.listener.onChannelRaidTo(userId, (event) => {
      this.onAlert({
        type: "raid",
        username: event.raidingBroadcasterDisplayName,
        amount: event.viewers,
      });
    });

    this.listener.onChannelCheer(userId, (event) => {
      this.onAlert({
        type: "cheer",
        username: event.userDisplayName ?? "Anonymous",
        message: event.message,
        amount: event.bits,
      });
    });

    this.listener.start();
    console.log("[twitch] EventSub WebSocket connected");
  }

  disconnect(): void {
    if (this.listener) {
      this.listener.stop();
      this.listener = null;
      console.log("[twitch] EventSub disconnected");
    }
  }
}
