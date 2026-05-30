import { RefreshingAuthProvider } from "@twurple/auth";
import { getTokens, saveTokens } from "../db/index.js";
import type { TwitchTokens } from "../types/index.js";

const SCOPES = [
  "channel:read:subscriptions",
  "moderator:read:followers",
  "bits:read",
];

export function getAuthUrl(clientId: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
  });
  return `https://id.twitch.tv/oauth2/authorize?${params}`;
}

export async function exchangeCode(
  clientId: string,
  clientSecret: string,
  code: string,
  redirectUri: string
): Promise<TwitchTokens> {
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Token exchange failed: ${res.status} ${body}`);
  }

  const data = await res.json() as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  // Fetch user info
  const userRes = await fetch("https://api.twitch.tv/helix/users", {
    headers: {
      Authorization: `Bearer ${data.access_token}`,
      "Client-Id": clientId,
    },
  });

  const userData = await userRes.json() as { data: Array<{ id: string; display_name: string }> };
  const user = userData.data[0];

  const tokens: TwitchTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
    userId: user.id,
    username: user.display_name,
  };

  saveTokens(tokens);
  return tokens;
}

export function createAuthProvider(clientId: string, clientSecret: string): RefreshingAuthProvider | null {
  const tokens = getTokens();
  if (!tokens) return null;

  const authProvider = new RefreshingAuthProvider({ clientId, clientSecret });

  authProvider.onRefresh((_userId, newTokenData) => {
    const current = getTokens();
    if (current) {
      saveTokens({
        ...current,
        accessToken: newTokenData.accessToken,
        refreshToken: newTokenData.refreshToken!,
        expiresAt: newTokenData.expiresIn
          ? Date.now() + newTokenData.expiresIn * 1000
          : current.expiresAt,
      });
    }
  });

  authProvider.addUser(tokens.userId, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: Math.max(0, Math.floor((tokens.expiresAt - Date.now()) / 1000)),
    obtainmentTimestamp: Date.now(),
    scope: SCOPES,
  });

  return authProvider;
}
