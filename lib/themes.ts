// To add a theme: add an entry here and a matching [data-theme="id"] block in app/themes.css.
export const THEMES = [
  { id: "dark", label: "Dark", swatch: ["#0e0f12", "#181a20", "#7c6cff"] },
  { id: "light", label: "Light", swatch: ["#f5f6f8", "#ffffff", "#4f46e5"] },
  { id: "midnight", label: "Midnight", swatch: ["#060a18", "#0f1730", "#5b8cff"] },
  { id: "ocean", label: "Ocean", swatch: ["#06171d", "#0c252e", "#22c3d6"] },
  { id: "purple", label: "Purple", swatch: ["#120b1d", "#1e1330", "#b07cff"] },
  { id: "emerald", label: "Emerald", swatch: ["#07130f", "#0e211a", "#2fd08c"] },
  { id: "sunset", label: "Sunset", swatch: ["#1a0f10", "#2a181a", "#ff8a5b"] },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];
export const THEME_KEY = "pm.theme";
