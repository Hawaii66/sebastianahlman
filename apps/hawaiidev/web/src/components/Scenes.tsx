import { useState } from "react";
import BallsScene from "./BallsScene";
import BoidsScene from "./BoidsScene";
import TerrainScene from "./TerrainScene";

type SceneName = "terrain" | "boids" | "balls";

export default function Scenes() {
  const [scene, setScene] = useState<SceneName>("terrain");

  return (
    <>
      <View scene={scene} />
      <nav style={navStyle}>
        <SceneButton
          current={scene}
          name="terrain"
          onSelect={setScene}
          label="Terrain"
        />
        <SceneButton
          current={scene}
          name="boids"
          onSelect={setScene}
          label="Boids"
        />
        <SceneButton
          current={scene}
          name="balls"
          onSelect={setScene}
          label="Balls"
        />
      </nav>
    </>
  );
}

function View({ scene }: { scene: SceneName }) {
  if (scene === "terrain") {
    return <TerrainScene />;
  }
  if (scene === "boids") {
    return <BoidsScene />;
  }
  return <BallsScene />;
}

function SceneButton({
  current,
  name,
  label,
  onSelect,
}: {
  current: SceneName;
  name: SceneName;
  label: string;
  onSelect: (scene: SceneName) => void;
}) {
  const selected = current === name;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(name)}
      style={selected ? activeButtonStyle : buttonStyle}
    >
      {label}
    </button>
  );
}

const navStyle = {
  position: "fixed",
  top: 16,
  right: 16,
  zIndex: 2,
  display: "flex",
  gap: 8,
  padding: 8,
  background: "rgba(0, 0, 0, 0.72)",
  borderRadius: 8,
} as const;

const buttonStyle = {
  background: "#1a1a1a",
  color: "#ffffff",
  border: "1px solid #444444",
  borderRadius: 4,
  padding: "6px 10px",
  font: "13px/1.2 system-ui, sans-serif",
  cursor: "pointer",
} as const;

const activeButtonStyle = {
  background: "#243044",
  color: "#ffffff",
  border: "1px solid #8fd0ff",
  borderRadius: 4,
  padding: "6px 10px",
  font: "13px/1.2 system-ui, sans-serif",
  cursor: "pointer",
} as const;
