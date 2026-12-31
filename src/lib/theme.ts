export type Theme = "system" | "light" | "dark" | "pink";

const KEY = "salary-manager:theme";

// A per-reader preference rather than part of the config, so it bypasses
// `storage`: a theme that fails to save costs nothing worth an alert.
export function storedTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" || t === "pink" ? t : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(theme: Theme = storedTheme()) {
  const systemTheme = () =>
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme === "system" ? systemTheme() : theme;
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // still applies for this visit
  }
  applyTheme(theme);
}
