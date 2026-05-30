import { useEffect, useState } from "react";
import type { AlertConfig } from "./types";
import { fetchAlerts } from "./api";
import { AlertCard } from "./AlertCard";
import { TwitchStatus } from "./TwitchStatus";
import "./index.css";

export default function App() {
  const [alerts, setAlerts] = useState<AlertConfig[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const data = await fetchAlerts();
    setAlerts(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div className="container"><p>Loading...</p></div>;

  return (
    <div className="container">
      <header>
        <h1>Stream Alerts</h1>
        <p className="subtitle">Configure alerts for your OBS overlay</p>
        <TwitchStatus onStatusChange={load} />
        <p className="hint">Add each alert as a separate OBS Browser Source using the URL shown on each card.</p>
      </header>

      <div className="alerts-grid">
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} onUpdate={load} />
        ))}
      </div>
    </div>
  );
}
