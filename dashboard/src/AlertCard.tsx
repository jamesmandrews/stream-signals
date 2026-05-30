import { useRef, useState } from "react";
import type { AlertConfig } from "./types";
import { updateAlert, uploadMedia, testAlert } from "./api";

const EVENT_LABELS: Record<string, string> = {
  follow: "Follow",
  subscribe: "Subscribe",
  gift_sub: "Gift Sub",
  raid: "Raid",
  cheer: "Cheer",
};

interface Props {
  alert: AlertConfig;
  onUpdate: () => void;
}

export function AlertCard({ alert, onUpdate }: Props) {
  const [saving, setSaving] = useState(false);
  const [duration, setDuration] = useState(alert.durationMs);
  const [volume, setVolume] = useState(alert.volume);
  const imageInput = useRef<HTMLInputElement>(null);
  const soundInput = useRef<HTMLInputElement>(null);

  const save = async (updates: Partial<AlertConfig>) => {
    setSaving(true);
    await updateAlert(alert.eventType, updates);
    onUpdate();
    setSaving(false);
  };

  const handleFileUpload = async (
    input: React.RefObject<HTMLInputElement | null>,
    field: "imagePath" | "soundPath"
  ) => {
    const file = input.current?.files?.[0];
    if (!file) return;
    setSaving(true);
    const path = await uploadMedia(file);
    await updateAlert(alert.eventType, { [field]: path });
    onUpdate();
    setSaving(false);
  };

  const handleTest = async () => {
    await testAlert(alert.eventType);
  };

  return (
    <div className={`alert-card ${alert.enabled ? "" : "disabled"}`}>
      <div className="card-header">
        <h2>{EVENT_LABELS[alert.eventType] || alert.eventType}</h2>
        <label className="toggle">
          <input
            type="checkbox"
            checked={alert.enabled}
            onChange={(e) => save({ enabled: e.target.checked })}
          />
          <span className="slider" />
        </label>
      </div>

      <div className="card-body">
        <div className="field">
          <label>Image / GIF</label>
          <div className="file-row">
            {alert.imagePath ? (
              <img src={alert.imagePath} alt="" className="preview" />
            ) : (
              <span className="no-file">No image</span>
            )}
            <input
              ref={imageInput}
              type="file"
              accept="image/*"
              onChange={() => handleFileUpload(imageInput, "imagePath")}
            />
          </div>
        </div>

        <div className="field">
          <label>Sound</label>
          <div className="file-row">
            {alert.soundPath ? (
              <span className="file-name">{alert.soundPath.split("/").pop()}</span>
            ) : (
              <span className="no-file">No sound</span>
            )}
            <input
              ref={soundInput}
              type="file"
              accept="audio/*"
              onChange={() => handleFileUpload(soundInput, "soundPath")}
            />
          </div>
        </div>

        <div className="field">
          <label>Duration: {duration / 1000}s</label>
          <input
            type="range"
            min={1000}
            max={15000}
            step={500}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            onMouseUp={() => save({ durationMs: duration })}
            onTouchEnd={() => save({ durationMs: duration })}
          />
        </div>

        <div className="field">
          <label>Volume: {Math.round(volume * 100)}%</label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            onMouseUp={() => save({ volume })}
            onTouchEnd={() => save({ volume })}
          />
        </div>

        <div className="field">
          <label>OBS Browser Source URL</label>
          <code className="obs-url">
            http://localhost:{window.location.port || 3000}/overlay/alert.html?type={alert.eventType}
          </code>
        </div>

        <div className="card-actions">
          <button className="btn test" onClick={handleTest}>
            Test Alert
          </button>
          {saving && <span className="saving">Saving...</span>}
        </div>
      </div>
    </div>
  );
}
