import { useEffect, useId, useRef, useState } from "react";

function normalizeUsername(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function landPath(username: string): string {
  return `/land/island?u=${encodeURIComponent(username)}`;
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through for insecure contexts (LAN IP over HTTP).
    }
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "0";
  field.style.width = "1px";
  field.style.height = "1px";
  field.style.padding = "0";
  field.style.border = "0";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(field);
  return ok;
}

export default function LandGate() {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const ready = normalizeUsername(username).length > 0;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!copied && !copyError) {
      return;
    }
    const timer = window.setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [copied, copyError]);

  const openIsland = () => {
    const name = normalizeUsername(username);
    if (!name) {
      inputRef.current?.focus();
      return;
    }
    window.location.assign(landPath(name));
  };

  const copyLink = async () => {
    const name = normalizeUsername(username);
    if (!name) {
      inputRef.current?.focus();
      return;
    }
    const url = `${window.location.origin}${landPath(name)}`;
    const ok = await copyText(url);
    setCopied(ok);
    setCopyError(!ok);
  };

  return (
    <div className="land-gate">
      <div className="land-gate-glow" aria-hidden="true" />
      <div className="land-gate-panel">
        <p className="land-gate-eyebrow">Your land</p>
        <label className="land-gate-label" htmlFor={inputId}>
          Enter a username to claim an island
        </label>
        <div className="land-gate-field">
          <span className="land-gate-at" aria-hidden="true">
            @
          </span>
          <input
            ref={inputRef}
            id={inputId}
            className="land-gate-input"
            type="text"
            name="username"
            autoComplete="username"
            spellCheck={false}
            maxLength={48}
            placeholder="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                openIsland();
              }
            }}
          />
        </div>
        <div className="land-gate-actions">
          <button
            type="button"
            className="land-gate-primary"
            disabled={!ready}
            onClick={openIsland}
          >
            View island
          </button>
          <button
            type="button"
            className="land-gate-secondary"
            disabled={!ready}
            onClick={() => {
              void copyLink();
            }}
          >
            {copied ? "Copied" : copyError ? "Copy failed" : "Copy link"}
          </button>
        </div>
        <p className="land-gate-back">
          <a href="/#terrain">Back home</a>
        </p>
      </div>
    </div>
  );
}
