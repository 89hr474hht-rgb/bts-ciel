/** Dessin de courbes en SVG, identique au build (PDF, sans JavaScript) et dans le navigateur. */
import { fonction } from './calc';

export type Courbe = { e: string; de?: number; a?: number; nom?: string; c?: number; pointille?: boolean; boutDe?: 'plein' | 'creux'; boutA?: 'plein' | 'creux' };
export type Point = { x: number; y: number; nom?: string; creux?: boolean; pos?: 'h' | 'b' | 'g' | 'd' };
export type Spec = {
  x: [number, number]; y: [number, number];
  f: Courbe[];
  /** Asymptotes : verticales, horizontales, obliques (expression) */
  v?: number[]; h?: number[]; o?: string[];
  pts?: Point[];
  /** Graduations : pas (défaut automatique) ; 'pi' = multiples de π/2 */
  pasx?: number | 'pi'; pasy?: number;
  /** Nom de la variable (x par défaut) */
  var?: string;
  /** Zone entre la courbe n°1 et l'axe : pour montrer le signe */
  signe?: boolean;
};
export type Etat = { params?: Record<string, number>; x0?: number | null; tangente?: boolean };

const r = (n: number) => Math.round(n * 100) / 100;
export const nombre = (n: number, d = 2) => {
  if (!Number.isFinite(n)) return '—';
  const s = (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ',').replace('-', '−');
  return s === '−0' ? '0' : s;
};
function pasAuto(min: number, max: number, px: number, mini: number) {
  const brut = ((max - min) / px) * mini;
  const p = 10 ** Math.floor(Math.log10(brut));
  return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= brut)!;
}
function libellePi(k: number) { // k multiples de π/2
  if (k === 0) return '0';
  const s = k < 0 ? '−' : '', a = Math.abs(k);
  if (a % 2 === 0) return `${s}${a === 2 ? '' : a / 2}π`;
  return `${s}${a === 1 ? '' : a}π/2`;
}

export function echelle(s: Spec, W: number, H: number) {
  const X = (x: number) => ((x - s.x[0]) / (s.x[1] - s.x[0])) * W;
  const Y = (y: number) => H - ((y - s.y[0]) / (s.y[1] - s.y[0])) * H;
  const invX = (px: number) => s.x[0] + (px / W) * (s.x[1] - s.x[0]);
  return { X, Y, invX };
}

export function evaluer(co: Courbe, variable = 'x') {
  const f = fonction(co.e, variable);
  return (x: number, p?: Record<string, number>) =>
    (co.de !== undefined && x < co.de - 1e-12) || (co.a !== undefined && x > co.a + 1e-12) ? NaN : f(x, p);
}

export function dessiner(s: Spec, W: number, H: number, etat: Etat = {}): string {
  const { X, Y } = echelle(s, W, H);
  const [x0, x1] = s.x, [y0, y1] = s.y;
  const out: string[] = [];
  const axeY = Math.min(Math.max(X(0), 0), W), axeX = Math.min(Math.max(Y(0), 0), H);
  // --- Grille et graduations
  const pi = s.pasx === 'pi';
  const px = pi ? Math.PI / 2 : (s.pasx as number | undefined) ?? pasAuto(x0, x1, W, 46);
  const py = s.pasy ?? pasAuto(y0, y1, H, 34);
  const ech = (v: number) => nombre(v, 4);
  for (let k = Math.ceil(x0 / px); k * px <= x1 + 1e-9; k++) {
    const gx = X(k * px);
    out.push(`<line class="g-grille" x1="${r(gx)}" x2="${r(gx)}" y1="0" y2="${H}"/>`);
    if (k !== 0 && gx > 10 && gx < W - 14) out.push(`<text class="g-num" x="${r(gx)}" y="${r(Math.min(axeX + 15, H - 4))}" text-anchor="middle">${pi ? libellePi(k) : ech(k * px)}</text>`);
  }
  for (let k = Math.ceil(y0 / py); k * py <= y1 + 1e-9; k++) {
    const gy = Y(k * py);
    out.push(`<line class="g-grille" x1="0" x2="${W}" y1="${r(gy)}" y2="${r(gy)}"/>`);
    if (k !== 0 && gy > 8 && gy < H - 6) out.push(`<text class="g-num" x="${r(axeY < 30 ? axeY + 6 : axeY - 6)}" y="${r(gy + 4)}" text-anchor="${axeY < 30 ? 'start' : 'end'}">${ech(k * py)}</text>`);
  }
  out.push(`<line class="g-axe" x1="0" x2="${W}" y1="${r(axeX)}" y2="${r(axeX)}"/><line class="g-axe" x1="${r(axeY)}" x2="${r(axeY)}" y1="0" y2="${H}"/>`);
  out.push(`<path class="g-fl" d="M${W} ${r(axeX)}l-8 -4v8z"/><path class="g-fl" d="M${r(axeY)} 0l-4 8h8z"/>`);
  if (X(0) >= 0 && X(0) <= W && Y(0) >= 0 && Y(0) <= H) out.push(`<text class="g-num" x="${r(axeY - 6)}" y="${r(axeX + 15)}" text-anchor="end">0</text>`);
  out.push(`<text class="g-nomaxe" x="${W - 6}" y="${r(Math.max(axeX - 8, 14))}" text-anchor="end">${s.var ?? 'x'}</text>`);

  // --- Asymptotes
  for (const v of s.v ?? []) out.push(`<line class="g-asy" x1="${r(X(v))}" x2="${r(X(v))}" y1="0" y2="${H}"/>`);
  for (const h of s.h ?? []) out.push(`<line class="g-asy" x1="0" x2="${W}" y1="${r(Y(h))}" y2="${r(Y(h))}"/>`);
  for (const o of s.o ?? []) {
    const f = fonction(o, s.var ?? 'x');
    out.push(`<line class="g-asy" x1="0" x2="${W}" y1="${r(Y(f(x0, etat.params)))}" y2="${r(Y(f(x1, etat.params)))}"/>`);
  }

  // --- Courbes
  const marge = (y1 - y0) * 3;
  s.f.forEach((co, i) => {
    const f = evaluer(co, s.var ?? 'x');
    const n = Math.max(240, Math.round(W * 1.2));
    let d = '', avant = NaN, aire = '';
    const de = Math.max(co.de ?? x0, x0), a = Math.min(co.a ?? x1, x1);
    for (let k = 0; k <= n; k++) {
      // Bornes ouvertes : on reste juste à l'intérieur
      const x = de + ((a - de) * (k === 0 ? 1e-6 : k === n ? n - 1e-6 : k)) / n;
      let y = f(x, etat.params);
      if (!Number.isFinite(y)) { avant = NaN; continue; }
      // Saut d'un bord à l'autre (asymptote verticale) : on lève le crayon
      const saut = Number.isFinite(avant) && (avant - y1) * (y - y0) < 0 && Math.abs(y - avant) > (y1 - y0) * 1.5 && (avant > y1) !== (y > y1);
      const yc = Math.max(y0 - marge, Math.min(y1 + marge, y));
      d += `${Number.isFinite(avant) && !saut ? 'L' : 'M'}${r(X(x))} ${r(Y(yc))}`;
      if (s.signe && i === 0) aire += `<line class="${y >= 0 ? 'g-pos' : 'g-neg'}" x1="${r(X(x))}" x2="${r(X(x))}" y1="${r(axeX)}" y2="${r(Y(yc))}"/>`;
      avant = y;
    }
    if (aire) out.push(aire);
    out.push(`<path class="g-c c${(co.c ?? i) % 4}${co.pointille ? ' poi' : ''}" d="${d}"/>`);
    for (const [b, x] of [[co.boutDe, co.de], [co.boutA, co.a]] as const) {
      if (!b || x === undefined) continue;
      const y = fonction(co.e, s.var ?? 'x')(x, etat.params);
      out.push(`<circle class="g-bout ${b} c${(co.c ?? i) % 4}" cx="${r(X(x))}" cy="${r(Y(y))}" r="4.5"/>`);
    }
  });

  // --- Points fixes
  for (const p of s.pts ?? []) {
    out.push(`<circle class="g-pt${p.creux ? ' creux' : ''}" cx="${r(X(p.x))}" cy="${r(Y(p.y))}" r="4.5"/>`);
    if (p.nom) {
      const [dx, dy, an] = ({ h: [0, -11, 'middle'], b: [0, 20, 'middle'], g: [-10, 5, 'end'], d: [10, 5, 'start'] } as const)[p.pos ?? 'h'];
      out.push(`<text class="g-nom" x="${r(X(p.x) + dx)}" y="${r(Y(p.y) + dy)}" text-anchor="${an}">${p.nom}</text>`);
    }
  }

  // --- Point mobile et tangente
  if (etat.x0 !== null && etat.x0 !== undefined) {
    for (const co of s.f.slice(0, etat.tangente ? 1 : s.f.length)) {
      const f = evaluer(co, s.var ?? 'x');
      const y = f(etat.x0, etat.params);
      if (!Number.isFinite(y)) continue;
      const i = s.f.indexOf(co);
      if (etat.tangente) {
        const m = pente(f, etat.x0, etat.params);
        if (Number.isFinite(m)) out.push(`<line class="g-tan" x1="0" x2="${W}" y1="${r(Y(y + m * (x0 - etat.x0)))}" y2="${r(Y(y + m * (x1 - etat.x0)))}"/>`);
      }
      out.push(`<line class="g-proj" x1="${r(X(etat.x0))}" x2="${r(X(etat.x0))}" y1="${r(axeX)}" y2="${r(Y(y))}"/><line class="g-proj" x1="${r(axeY)}" x2="${r(X(etat.x0))}" y1="${r(Y(y))}" y2="${r(Y(y))}"/>`);
      out.push(`<circle class="g-mob c${(co.c ?? i) % 4}" cx="${r(X(etat.x0))}" cy="${r(Y(y))}" r="7"/>`);
    }
  }
  return `<svg class="g-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe représentative">${out.join('')}</svg>`;
}

export function pente(f: (x: number, p?: Record<string, number>) => number, x: number, p?: Record<string, number>) {
  const h = 1e-5 * (1 + Math.abs(x));
  const g = f(x - h, p), d = f(x + h, p);
  if (Number.isFinite(g) && Number.isFinite(d)) {
    const m = (d - g) / (2 * h);
    return Math.abs(m) > 1e4 ? NaN : m;
  }
  return NaN;
}
