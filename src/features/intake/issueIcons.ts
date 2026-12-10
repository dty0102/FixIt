/** Icon names from the rules bundle → emoji, so icons work the same on iOS, Android and web. */
const ICONS: Record<string, string> = {
  heat: "🌡️",
  hot_water: "🚿",
  water: "💧",
  mold: "🦠",
  bug: "🪳",
  rat: "🐀",
  paint: "🎨",
  electric: "⚡",
  gas: "🔥",
  lock: "🔒",
  alarm: "🚨",
  window: "🪟",
  elevator: "🛗",
  wall: "🧱",
  building: "🏢",
  more: "➕",
};

export function issueIcon(name: string): string {
  return ICONS[name] ?? "🔧";
}
