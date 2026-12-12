/** Approximate subsolar point (good to ~1°), enough to draw the day/night terminator. */
export function subsolarPoint(date: Date): { lat: number; lon: number } {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const n = (date.getTime() - start) / 86_400_000;
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (n + 10));
  const b = ((2 * Math.PI) / 364) * (n - 81);
  const eqTimeMin = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let lon = -15 * (utcHours - 12 + eqTimeMin / 60);
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { lat: decl, lon };
}

/** Night-side polygon in equirectangular coords (viewBox 0 0 360 180). */
export function nightPolygon(date: Date): string {
  const { lat: decl, lon: sLon } = subsolarPoint(date);
  const rad = Math.PI / 180;
  const tanD = Math.tan((Math.abs(decl) < 0.1 ? 0.1 : decl) * rad);
  const pts: string[] = [];
  for (let lon = -180; lon <= 180; lon += 2) {
    const lat = Math.atan(-Math.cos((lon - sLon) * rad) / tanD) / rad;
    pts.push(`${lon + 180},${(90 - lat).toFixed(2)}`);
  }
  const poleY = decl > 0 ? 180 : 0;
  return `0,${poleY} ${pts.join(' ')} 360,${poleY}`;
}
