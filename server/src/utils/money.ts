export function roundHalfUp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value >= 0
    ? Math.floor(value + 0.5)
    : -Math.floor(-value + 0.5);
}

export function percentOf(amountPaise: number, percent: number): number {
  return roundHalfUp((amountPaise * percent) / 100);
}
