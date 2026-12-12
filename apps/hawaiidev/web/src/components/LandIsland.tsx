import { useEffect, useMemo, useState } from "react";
import TerrainScene from "./TerrainScene";

function readUsername(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return (new URLSearchParams(window.location.search).get("u") ?? "").trim();
}

export default function LandIsland() {
  const [username, setUsername] = useState("");

  useEffect(() => {
    const name = readUsername();
    if (!name) {
      window.location.replace("/land");
      return;
    }
    setUsername(name);
  }, []);

  const title = useMemo(
    () => (username ? `@${username}` : "Island"),
    [username],
  );

  useEffect(() => {
    if (!username) {
      return;
    }
    document.title = `${title} — @hawaiidev`;
  }, [title, username]);

  if (!username) {
    return <div className="land-island-loading" aria-hidden="true" />;
  }

  return (
    <>
      <header className="land-island-header">
        <p className="land-island-eyebrow">Island</p>
        <h1 className="land-island-name">{title}</h1>
        <p className="land-island-nav">
          <a href="/land">Change username</a>
          <span aria-hidden="true">·</span>
          <a href="/#terrain">Home</a>
        </p>
      </header>
      <TerrainScene seed={username} allowReroll={false} />
      <div className="terrain-pan" aria-hidden="true">
        <svg
          className="terrain-pan-icon"
          viewBox="0 0 96 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M18 28H8M8 28L14 22M8 28L14 34"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M78 28H88M88 28L82 22M88 28L82 34"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M48 12V6M48 6L42 12M48 6L54 12"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M48 44V50M48 50L42 44M48 50L54 44"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="48"
            cy="28"
            r="9"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="48" cy="28" r="2.2" fill="currentColor" />
        </svg>
      </div>
    </>
  );
}
