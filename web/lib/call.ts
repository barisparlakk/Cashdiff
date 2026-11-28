export function formatCallTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return [minutes, seconds % 60].map(part => String(part).padStart(2, "0")).join(":");
}

export function orbScale(volume: number, speaking: boolean) {
  const level = Number.isNaN(volume) ? 0 : Math.max(0, Math.min(1, volume));
  return 1 + level * (speaking ? 0.35 : 0.12);
}
