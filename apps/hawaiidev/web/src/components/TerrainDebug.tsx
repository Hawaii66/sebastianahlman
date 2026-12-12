import { TerrainConfigs } from "@sebastianahlman/terrain";
import { useEffect, useMemo, useState } from "react";
import TerrainScene from "./TerrainScene";
import { typeForSeed } from "./terrain-seed";

const TypeOptions = TerrainConfigs.map((entry) => entry.key);
const SeedDebounceMs = 280;

function normalizeType(value: string, fallback: string): string {
  return TypeOptions.includes(value) ? value : fallback;
}

function normalizeSeed(value: string): string {
  return value.trim() || "default";
}

export default function TerrainDebug() {
  const defaultType = TypeOptions[0] ?? "Grass";
  const initialSeed = "default";
  const initialType = typeForSeed(initialSeed);
  const [draftType, setDraftType] = useState(initialType);
  const [draftSeed, setDraftSeed] = useState(initialSeed);
  const [view, setView] = useState({ type: initialType, seed: initialSeed });

  useEffect(() => {
    const seed = normalizeSeed(draftSeed);
    const timer = window.setTimeout(() => {
      const type = typeForSeed(seed);
      setDraftType(type);
      setView((prev) =>
        prev.type === type && prev.seed === seed ? prev : { type, seed },
      );
    }, SeedDebounceMs);
    return () => window.clearTimeout(timer);
  }, [draftSeed]);

  const sceneKey = useMemo(
    () => `${view.type}:${view.seed}`,
    [view.seed, view.type],
  );

  return (
    <div className="balls-debug">
      <aside className="balls-debug-panel">
        <p className="balls-debug-kicker">/debug/terrain</p>
        <h1>Terrain</h1>
        <p className="balls-debug-note">
          Changing seed also sets type from the live weighted picker. You can
          still override type manually for the current seed.
        </p>

        <label>
          Type
          <select
            value={draftType}
            onChange={(event) => {
              const type = normalizeType(event.target.value, defaultType);
              setDraftType(type);
              setView((prev) => ({ ...prev, type }));
            }}
          >
            {TypeOptions.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </label>

        <label>
          Seed
          <input
            type="text"
            value={draftSeed}
            spellCheck={false}
            onChange={(event) => setDraftSeed(event.target.value)}
          />
        </label>

        <div className="balls-debug-actions">
          <button
            type="button"
            className="balls-debug-secondary"
            onClick={() => {
              setDraftSeed(crypto.randomUUID());
            }}
          >
            Random seed
          </button>
        </div>

        <div className="balls-debug-status">
          <div>
            <span>Viewing</span>
            <strong>
              {view.type} · {view.seed}
            </strong>
          </div>
        </div>
      </aside>

      <div className="balls-debug-stage terrain-debug-stage">
        <TerrainScene
          key={sceneKey}
          seed={view.seed}
          type={view.type}
          allowReroll={false}
        />
      </div>
    </div>
  );
}
