/** Écran d'oscilloscope simulé : même dessin au build et dans le navigateur. */
import { onde, si, arrondi, borne, DEUXPI, ligne, texte, cote, nombre, type Forme } from './phys';

export type Voie = { forme: Forme; f: number; a: number; off: number; /** degrés */ phase: number; dc: boolean; vdiv: number; pos: number; nom?: string };
export type Ecran = {
  voies: Voie[]; sdiv: number; niveau: number;
  /** décalage (s) quand la trace n'est pas synchronisée */
  glisse?: number;
  fleche?: boolean;
  /** positions des curseurs de temps, en divisions (0 à 10) */
  curseurs?: [number, number] | null;
  /** portion visible de la trace, en divisions, et point lumineux */
  de?: number; a?: number; spot?: number | null;
  math?: boolean;
};
export const VDIV = [0.05, 0.1, 0.2, 0.5, 1, 2, 5];
export const SDIV = [5e-6, 1e-5, 2.5e-5, 5e-5, 1e-4, 2.5e-4, 5e-4, 1e-3, 2.5e-3, 5e-3, 1e-2, 2.5e-2, 5e-2, 0.1, 0.25, 0.5];

export const tension = (v: Voie, t: number) => (v.dc ? v.off : 0) + v.a * onde(v.forme, DEUXPI * v.f * t + (v.phase * Math.PI) / 180);
const centre = (v: Voie) => (v.dc ? v.off : 0);
/** Sans réglage du déclenchement, l'appareil se place tout seul au milieu du signal */
const niveau = (e: Ecran) => (e.fleche ? e.niveau : centre(e.voies[0]));
export const synchro = (e: Ecran) => Math.abs(niveau(e) - centre(e.voies[0])) < e.voies[0].a * 0.995;
/** Instant où la voie 1 passe le niveau de déclenchement en montant */
export function t0(e: Ecran): number {
  const v = e.voies[0];
  const s = borne((niveau(e) - centre(v)) / v.a, -1, 1);
  const th = v.forme === 'sinus' ? Math.asin(s) : v.forme === 'triangle' ? (s * Math.PI) / 2 : 0;
  return (th - (v.phase * Math.PI) / 180) / (DEUXPI * v.f);
}

export function ecran(e: Ecran, W: number): string {
  const cx = W / 10, H = Math.round(W * 0.8), cy = H / 8;
  const out: string[] = [];
  for (let i = 0; i <= 10; i++) out.push(ligne(i * cx, 0, i * cx, H, i === 5 ? 'ph-axe' : 'ph-grille fort'));
  for (let j = 0; j <= 8; j++) out.push(ligne(0, j * cy, W, j * cy, j === 4 ? 'ph-axe' : 'ph-grille fort'));
  let tics = '';
  for (let i = 1; i < 50; i++) if (i % 5) tics += `M${arrondi((i * cx) / 5)} ${arrondi(H / 2 - 3)}v6`;
  for (let j = 1; j < 40; j++) if (j % 5) tics += `M${arrondi(W / 2 - 3)} ${arrondi((j * cy) / 5)}h6`;
  out.push(`<path class="ph-axe" d="${tics}"/>`);

  const base = t0(e) + (e.glisse ?? 0);
  const n = Math.round(W * 2.5);
  const de = e.de ?? 0, a = e.a ?? 10;
  const courbe = (u: (t: number) => number, vdiv: number, pos: number, cls: string, g = 0) => {
    if (a <= de) return;
    let d = '';
    for (let k = 0; k <= n; k++) {
      const x = (k / n) * 10;
      if (x < de || x > a) continue;
      const y = borne(4 - pos - u((x - 5) * e.sdiv + base + g) / vdiv, -0.2, 8.2);
      d += `${d ? 'L' : 'M'}${arrondi(x * cx)} ${arrondi(y * cy)}`;
    }
    if (d) out.push(`<path class="ph-tr ${cls}" d="${d}"/>`);
  };
  const instable = !synchro(e);
  [...e.voies].reverse().forEach((v, k, l) => {
    const i = l.length - 1 - k;
    if (instable && i === 0) for (const g of [0.31, 0.67]) courbe((t) => tension(v, t), v.vdiv, v.pos, 'a pale', g / v.f);
    courbe((t) => tension(v, t), v.vdiv, v.pos, i ? 'b' : 'a');
  });
  if (e.math && e.voies[1]) courbe((t) => tension(e.voies[0], t) - tension(e.voies[1], t), e.voies[0].vdiv, 0, 'r');
  e.voies.forEach((v, i) => {
    const y = borne(4 - v.pos, 0.2, 7.8) * cy, x = i && v.pos === e.voies[0].pos ? 17 : 0; // zéros superposés : côte à côte
    out.push(`<path class="ph-pt ${i ? 'b' : 'a'}" style="stroke:none" d="M${x} ${arrondi(y - 7)}h9l7 7l-7 7h-9z"/><text x="${x + 3}" y="${arrondi(y + 3.6)}" style="fill:var(--tile);font-size:10px;font-weight:700">${i + 1}</text>`);
    if (e.spot != null) {
      const u = tension(v, (e.spot - 5) * e.sdiv + base);
      out.push(`<circle class="ph-pt ${i ? 'b' : 'a'}" cx="${arrondi(e.spot * cx)}" cy="${arrondi(borne(4 - v.pos - u / v.vdiv, 0, 8) * cy)}" r="6"/>`);
    }
  });
  if (e.fleche) {
    const v = e.voies[0], y = borne(4 - v.pos - e.niveau / v.vdiv, 0.1, 7.9) * cy;
    out.push(ligne(0, y, W, y, 'ph-tir'), `<path d="M${W} ${arrondi(y - 7)}h-8l-7 7l7 7h8z" style="fill:var(--grass-9)"/><path d="M${W / 2 - 6} 0h12l-6 9z" style="fill:var(--grass-9)"/>`);
  }
  if (e.curseurs) {
    const [x1, x2] = e.curseurs.map((x) => x * cx);
    out.push(`<line x1="${arrondi(x1)}" x2="${arrondi(x1)}" y1="0" y2="${H}" class="os-cur"/><line x1="${arrondi(x2)}" x2="${arrondi(x2)}" y1="0" y2="${H}" class="os-cur"/>`);
    if (Math.abs(x2 - x1) > 20) out.push(cote(x1, H - 14, x2, H - 14));
    out.push(texte(borne((x1 + x2) / 2, 20, W - 20), H - 20, 'Δt', 'middle', 'b halo'));
  }
  return `<svg class="ph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Écran d'oscilloscope">${out.join('')}</svg>`;
}

/** Bandeau sous l'écran, comme sur l'appareil */
export function bandeau(e: Ecran): string {
  const vs = e.voies.map((v, i) => `<span class="${i ? 'b' : 'a'}">CH${i + 1} ${si(v.vdiv, 'V')}/div ${v.dc ? 'DC' : 'AC'}</span>`);
  return `${vs.join('')}<span>M ${si(e.sdiv, 's')}/div</span>${e.fleche ? `<span class="${synchro(e) ? 'ok' : 'ko'}">${synchro(e) ? 'Trig OK' : 'Pas de trig'}</span>` : ''}`;
}

/** Mesures automatiques d'une voie */
export function mesures(v: Voie): [string, string][] {
  const l: [string, string][] = [['Vmax', si(v.a + (v.dc ? v.off : 0), 'V')], ['Crête à crête', si(2 * v.a, 'V')], ['Période T', si(1 / v.f, 's')], ['Fréquence f', si(v.f, 'Hz')]];
  if (v.off) l.push(['Moyenne', si(v.dc ? v.off : 0, 'V')]);
  return l;
}
export const lireCurseurs = (c: [number, number], sdiv: number): [string, string][] => {
  const d = Math.abs(c[1] - c[0]);
  return [['Écart', `${nombre(d, 1)} div`], ['Δt', `${nombre(d, 1)} × ${si(sdiv, 's')} = ${si(d * sdiv, 's')}`], ['1/Δt', d ? si(1 / (d * sdiv), 'Hz') : '—']];
};
