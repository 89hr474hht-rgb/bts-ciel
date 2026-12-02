/** Plan complexe en SVG (build et navigateur). */
import { nombre } from './graphe';
export type Z = { re: number; im: number; nom?: string; c?: number; vecteur?: boolean };
export type PlanSpec = { max: number; pts: Z[]; cercles?: { re: number; im: number; r: number }[]; arc?: number | null; proj?: boolean; segments?: [number, number][] };

const r = (n: number) => Math.round(n * 100) / 100;

export function plan(s: PlanSpec, T: number): string {
  const k = T / 2 / s.max;
  const X = (x: number) => T / 2 + x * k, Y = (y: number) => T / 2 - y * k;
  const out: string[] = [];
  const pas = s.max <= 2.6 ? 0.5 : s.max <= 6 ? 1 : s.max <= 12 ? 2 : 5;
  for (let i = Math.ceil(-s.max / pas); i * pas <= s.max; i++) {
    const g = r(X(i * pas)), h = r(Y(i * pas));
    out.push(`<line class="g-grille" x1="${g}" x2="${g}" y1="0" y2="${T}"/><line class="g-grille" x1="0" x2="${T}" y1="${h}" y2="${h}"/>`);
    if (i && Number.isInteger(i * pas) && g > 10 && g < T - 14) out.push(`<text class="g-num" x="${g}" y="${T / 2 + 15}" text-anchor="middle">${nombre(i * pas)}</text>`);
    if (i && Number.isInteger(i * pas) && h > 12 && h < T - 8) out.push(`<text class="g-num" x="${T / 2 - 6}" y="${h + 4}" text-anchor="end">${i * pas === 1 ? 'i' : i * pas === -1 ? '−i' : nombre(i * pas) + 'i'}</text>`);
  }
  out.push(`<line class="g-axe" x1="0" x2="${T}" y1="${T / 2}" y2="${T / 2}"/><line class="g-axe" x1="${T / 2}" x2="${T / 2}" y1="0" y2="${T}"/><text class="g-num" x="${T / 2 - 6}" y="${T / 2 + 15}" text-anchor="end">O</text>`);
  for (const c of s.cercles ?? []) out.push(`<circle class="g-cercle" cx="${r(X(c.re))}" cy="${r(Y(c.im))}" r="${r(c.r * k)}"/>`);
  for (const [a, b] of s.segments ?? []) { const p = s.pts[a], q = s.pts[b]; out.push(`<line class="g-proj" x1="${r(X(p.re))}" y1="${r(Y(p.im))}" x2="${r(X(q.re))}" y2="${r(Y(q.im))}"/>`); }
  if (s.proj && s.pts[0]) { const p = s.pts[0]; out.push(`<path class="g-proj" d="M${r(X(p.re))} ${T / 2}V${r(Y(p.im))}H${T / 2}" fill="none"/>`); }
  if (s.arc !== undefined && s.arc !== null && Math.abs(s.arc) > 0.02) {
    const R = Math.min(34, T / 9), a = s.arc;
    out.push(`<path class="g-arc" d="M${T / 2 + R} ${T / 2}A${R} ${R} 0 ${Math.abs(a) > Math.PI ? 1 : 0} ${a > 0 ? 0 : 1} ${r(T / 2 + R * Math.cos(a))} ${r(T / 2 - R * Math.sin(a))}"/>`);
  }
  s.pts.forEach((p, i) => {
    const x = r(X(p.re)), y = r(Y(p.im)), c = (p.c ?? i) % 4;
    if (p.vecteur !== false) out.push(`<line class="g-vec c${c}" x1="${T / 2}" y1="${T / 2}" x2="${x}" y2="${y}"/>`);
    out.push(`<circle class="g-mob c${c}" cx="${x}" cy="${y}" r="6"/>`);
    if (p.nom) out.push(`<text class="g-nom" x="${r(Math.max(14, Math.min(T - 14, x + (p.re >= 0 ? 12 : -12))))}" y="${r(Math.max(14, Math.min(T - 6, y + (p.im >= 0 ? -9 : 19))))}" text-anchor="${p.re >= 0 ? (x > T - 60 ? 'end' : 'start') : x < 60 ? 'start' : 'end'}">${p.nom}</text>`);
  });
  return `<svg class="g-svg" viewBox="0 0 ${T} ${T}" role="img" aria-label="Plan complexe">${out.join('')}</svg>`;
}
