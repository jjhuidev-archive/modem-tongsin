"use client";

export type ThemeMode = "classic" | "terminal";

const THEME_KEY = "modem_tongsin_theme";

export function loadPersistedTheme(): ThemeMode {
  if (typeof window === "undefined") return "classic";
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === "classic" || raw === "terminal") return raw;
  } catch {
    /* private mode / quota */
  }
  return "classic";
}

export function persistTheme(theme: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode / quota */
  }
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === "classic" ? "terminal" : "classic";
}