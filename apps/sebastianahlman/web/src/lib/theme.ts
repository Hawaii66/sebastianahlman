export type ThemeMode = "light" | "dark" | "auto";

export const THEME_STORAGE_KEY = "theme";

export const THEME_INIT_SCRIPT =
  '(function(){try{var stored=window.localStorage.getItem("' +
  THEME_STORAGE_KEY +
  '");var mode=(stored==="light"||stored==="dark"||stored==="auto")?stored:"auto";var prefersDark=window.matchMedia("(prefers-color-scheme: dark)").matches;var resolved=mode==="auto"?(prefersDark?"dark":"light"):mode;var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(resolved);if(mode==="auto"){root.removeAttribute("data-theme")}else{root.setAttribute("data-theme",mode)}root.style.colorScheme=resolved;}catch(e){}})();';

export function isThemeMode(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark" || value === "auto";
}

export function nextThemeMode(mode: ThemeMode): ThemeMode {
  return mode === "light" ? "dark" : mode === "dark" ? "auto" : "light";
}

export function resolveThemeMode(mode: ThemeMode): "light" | "dark" {
  if (mode === "auto") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return mode;
}

export function applyThemeMode(mode: ThemeMode) {
  const resolved = resolveThemeMode(mode);
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);

  if (mode === "auto") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", mode);
  }

  root.style.colorScheme = resolved;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const forced = meta.getAttribute("data-theme-color-fixed");
    if (!forced) {
      meta.setAttribute(
        "content",
        resolved === "dark" ? "#141210" : "#ffffff",
      );
    }
  }
}
