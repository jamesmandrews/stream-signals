import { useEffect, useState } from "react";
import type { AuthStatus } from "./api";
import { fetchAuthStatus, disconnectTwitch } from "./api";

interface Props {
  onStatusChange: () => void;
}

export function TwitchStatus({ onStatusChange }: Props) {
  const [status, setStatus] = useState<AuthStatus | null>(null);

  const load = async () => {
    const s = await fetchAuthStatus();
    setStatus(s);
  };

  useEffect(() => { load(); }, []);

  const handleDisconnect = async () => {
    await disconnectTwitch();
    await load();
    onStatusChange();
  };

  if (!status) return null;

  return (
    <div className="twitch-status">
      {status.connected ? (
        <>
          <span className="status-dot connected" />
          <span>Connected as <strong>{status.username}</strong></span>
          <button className="btn disconnect" onClick={handleDisconnect}>
            Disconnect
          </button>
        </>
      ) : (
        <>
          <span className="status-dot disconnected" />
          <span>Not connected to Twitch</span>
          <a className="btn connect" href="/api/auth/login">
            Connect Twitch
          </a>
        </>
      )}
    </div>
  );
}
