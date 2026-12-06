/** Dessins SVG des figures de physique (build + navigateur). W = largeur réelle en pixels. */
import { arrondi as r, borne, cote, dB, deg, filtre, ligne, nombre, si, svg, texte, trace, DEUXPI, type Filtre } from './phys';

/* ---------- Signal périodique et ses grandeurs ---------- */
export type Grandeur = 'tout' | 'amplitude' | 'crete' | 'periode' | 'moyenne' | 'efficace';
export function signal(W: number, a: number, off: number, g: Grandeur): string {
  const H = Math.round(Math.max(210, Math.min(280, W * 0.5))), gx = 34, dx = W - 14;
  const Y = (u: number) => H / 2 - (u / 6) * (H / 2 - 12), X = (t: number) => gx + (t / 2) * (dx - gx);
  const vu = (k: Grandeur) => g === 'tout' || g === k;
  const o: string[] = [];
  for (let u = -4; u <= 4; u += 2) o.push(ligne(gx, Y(u), dx, Y(u), 'ph-grille'), texte(gx - 6, Y(u) + 4, nombre(u), 'end', 'ph-num'));
  o.push(ligne(gx, Y(0), dx, Y(0), 'ph-axe'), ligne(gx, 6, gx, H - 6, 'ph-axe'), texte(gx + 6, 14, 'u (V)', 'start', 'mu'), texte(dx, Y(0) + 16, 't', 'end', 'mu'));
  if (g === 'efficace') {
    const e = a / Math.SQRT2;
    o.push(`<rect x="${gx}" y="${r(Y(off + e))}" width="${r(dx - gx)}" height="${r(Y(off - e) - Y(off + e))}" style="fill:var(--grass-a3)"/>`, ligne(gx, Y(off + e), dx, Y(off + e), 'ph-tr c fin'), ligne(gx, Y(off - e), dx, Y(off - e), 'ph-tr c fin'));
  }
  if (vu('moyenne') && off) o.push(ligne(gx, Y(off), dx, Y(off), 'ph-tr c fin'));
  o.push(`<path class="ph-tr a" d="${trace(160, (k) => [X(k * 2), Y(off + a * Math.sin(DEUXPI * k * 2))])}"/>`);
  const lab = (x: number, y: number, t: string, an = 'start', c = 'b halo') => o.push(texte(x, y, t, an, c));
  if (vu('periode')) { o.push(cote(X(0.25), Y(off + a) - 10, X(1.25), Y(off + a) - 10)); lab(X(0.75), Y(off + a) - 16, 'T', 'middle'); }
  if (vu('amplitude')) { o.push(cote(X(0.25), Y(off), X(0.25), Y(off + a))); lab(X(0.25) + 6, Y(off + a * 0.42), 'amplitude'); }
  if (vu('crete')) { o.push(ligne(X(0.75), Y(off - a), X(1.75), Y(off - a), 'ph-tir'), cote(X(1.25), Y(off - a), X(1.25), Y(off + a), 'ph-cote b')); W < 420 ? lab(X(1.25) - 6, Y(off - a * 0.6), 'crête à crête', 'end', 'b cb halo') : lab(X(1.25) + 7, Y(off - a * 0.55), 'crête à crête', 'start', 'b cb halo'); }
  if (vu('moyenne')) lab(dx - 4, Y(off) + (W < 420 && g === 'tout' ? 15 : -6), off ? `moyenne ${nombre(off)} V` : 'moyenne 0 V', 'end', 'b cc halo');
  if (g === 'efficace') lab(dx - 4, Y(off + a / Math.SQRT2) - 6, 'valeur efficace', 'end', 'b cc halo');
  return svg(W, H, o.join(''), 'Signal périodique et ses grandeurs');
}

/* ---------- Déphasage ---------- */
export function dephasage(W: number, phi: number): string {
  const H = Math.round(Math.max(220, Math.min(290, W * 0.5))), m = 34, A = H / 2 - m;
  const X = (t: number) => 8 + (t / 2) * (W - 16), Y = (u: number) => H / 2 - u * A;
  const o = [ligne(0, H / 2, W, H / 2, 'ph-axe')];
  for (let k = 0; k <= 10; k++) o.push(ligne(X(k / 5), m - 6, X(k / 5), H - m + 6, 'ph-grille'));
  const d = phi / 360, xe = X(1.25), xs = X(1.25 - d);
  o.push(ligne(X(0.25), 14, X(0.25), H / 2, 'ph-tir'), ligne(xe, 14, xe, H - 12, 'ph-tir'), ligne(xs, Y(0.7), xs, H - 12, 'ph-tir'));
  o.push(`<path class="ph-tr a" d="${trace(200, (k) => [X(2 * k), Y(Math.sin(DEUXPI * 2 * k))])}"/><path class="ph-tr b" d="${trace(200, (k) => [X(2 * k), Y(0.7 * Math.sin(DEUXPI * (2 * k + d)))])}"/>`);
  o.push(cote(X(0.25), 18, xe, 18), texte(X(0.75), 14, 'T', 'middle', 'b halo'));
  if (Math.abs(xe - xs) > 14) o.push(cote(xe, H - 16, xs, H - 16, 'ph-cote b'));
  o.push(texte((xe + xs) / 2, H - 22, 'Δt', 'middle', 'b cb halo'));
  o.push(`<circle class="ph-pt a" cx="${r(xe)}" cy="${r(Y(1))}" r="5.5"/><circle class="ph-pt b" cx="${r(xs)}" cy="${r(Y(0.7))}" r="5.5"/>`);
  return svg(W, H, o.join(''), 'Deux sinusoïdes décalées');
}

/* ---------- Diviseur de tension : triangle de Ve, VR, VC ---------- */
export function diviseur(W: number, x: number, type: Filtre): string {
  const H = Math.round(Math.min(230, W * 0.5 + 48)), L = Math.min(W - 60, (H - 46) * 2), x0 = (W - L) / 2, y0 = H - 30;
  const { g, phi } = filtre(type, x), an = Math.abs(phi);
  const px = x0 + L * g * Math.cos(an), py = y0 - L * g * Math.sin(an);
  const nomS = type === 'passe-bas' ? 'VC' : 'VR', nomA = type === 'passe-bas' ? 'VR' : 'VC';
  const o = [`<path class="ph-tir" d="M${r(x0)} ${r(y0)}A${r(L / 2)} ${r(L / 2)} 0 0 1 ${r(x0 + L)} ${r(y0)}"/>`];
  const ra = Math.min(46, L * g * 0.5);
  if (ra > 8) o.push(`<path d="M${r(x0 + ra)} ${r(y0)}A${r(ra)} ${r(ra)} 0 0 0 ${r(x0 + ra * Math.cos(an))} ${r(y0 - ra * Math.sin(an))}" class="ph-axe"/>`);
  o.push(ligne(x0, y0, x0 + L, y0, 'ph-tr a'), ligne(x0, y0, px, py, 'ph-tr b'), ligne(px, py, x0 + L, y0, 'ph-tr c'), `<circle class="ph-pt n" cx="${r(px)}" cy="${r(py)}" r="7"/>`);
  o.push(texte(x0 + L / 2, y0 + 20, 'Ve (toute la tension)', 'middle', 'b ca'));
  o.push(texte((x0 + px) / 2 - 10, (y0 + py) / 2 - 6, `Vs = ${nomS}`, 'end', 'b cb halo'), texte((px + x0 + L) / 2 + 10, (py + y0) / 2 - 6, nomA, 'start', 'b cc halo'));
  return svg(W, H, o.join(''), 'Partage de la tension entre R et C');
}

/* ---------- Décibel ---------- */
export function decibel(W: number, g: number): string {
  const H = 210, b = H - 24, h = b - 22, o: string[] = [];
  const lx = W * 0.06, lw = Math.min(96, W * 0.16), x2 = lx + lw + W * 0.07, xr = W * 0.72;
  o.push(ligne(0, b, x2 + lw + 14, b, 'ph-axe'));
  o.push(`<rect x="${r(lx)}" y="${b - h}" width="${r(lw)}" height="${h}" rx="4" style="fill:var(--blue-9)"/><rect x="${r(x2)}" y="${r(b - h * g)}" width="${r(lw)}" height="${r(Math.max(1.5, h * g))}" rx="${h * g > 8 ? 4 : 0}" style="fill:var(--orange-9)"/>`);
  o.push(texte(lx + lw / 2, b + 17, 'Ve', 'middle', 'b ca'), texte(x2 + lw / 2, b + 17, 'Vs', 'middle', 'b cb'), texte(x2 + lw / 2, b - h * g - 7, `× ${nombre(g, 3)}`, 'middle', 'b halo'));
  const Y = (d: number) => b - h + (-d / 40) * h;
  o.push(ligne(xr, b - h, xr, b, 'ph-axe'));
  for (let d = 0; d >= -40; d -= 10) o.push(ligne(xr - 5, Y(d), xr + 5, Y(d), 'ph-axe'), texte(xr - 10, Y(d) + 4, nombre(d), 'end', 'ph-num'));
  const v = borne(dB(g), -40, 0);
  o.push(`<path d="M${r(xr + 3)} ${r(Y(v))}l11 -7v14z" style="fill:var(--orange-9)"/>`, texte(xr + 20, Y(v) + 5, `${nombre(v, 1)} dB`, 'start', 'b cb'));
  o.push(texte(xr, b + 17, 'échelle en dB', 'middle', 'mu'));
  return svg(W, H, o.join(''), 'Rapport de tensions et décibels');
}

/* ---------- Échelle linéaire / logarithmique ---------- */
const milliers = (v: number) => (v >= 1000 ? `${nombre(v / 1000)} k` : nombre(v));
export function echelle(W: number, m: number, v: number): string {
  const H = 132, g = 14, d = W - 26, y = 66;
  const X = (x: number) => g + (d - g) * ((1 - m) * ((x - 1) / 9999) + (m * Math.log10(x)) / 4);
  const o = [ligne(g, y, d, y, 'ph-axe')];
  for (let k = 0; k < 4; k++) for (let n = 1; n < 10; n++) { const h = n === 1 ? 14 : n === 5 ? 10 : 6; o.push(ligne(X(n * 10 ** k), y - h, X(n * 10 ** k), y + h, n === 1 ? 'ph-axe' : 'ph-grille fort')); }
  o.push(ligne(X(1e4), y - 14, X(1e4), y + 14, 'ph-axe'));
  let avant = -99;
  for (const n of [1e4, 1e3, 100, 10, 1].reverse()) {
    if (X(n) - avant < 30) continue;
    avant = X(n);
    o.push(texte(X(n), y + 30, milliers(n), 'middle', 'ph-num'));
  }
  if (m > 0.98) for (let k = 0; k < 4; k++) o.push(cote(X(10 ** k) + 2, y + 44, X(10 ** (k + 1)) - 2, y + 44, 'ph-cote c'), texte((X(10 ** k) + X(10 ** (k + 1))) / 2, y + 60, '× 10', 'middle', 'cc'));
  o.push(ligne(X(v), 22, X(v), y, 'ph-tr b'), `<circle class="ph-pt b" cx="${r(X(v))}" cy="${y}" r="7"/>`, texte(borne(X(v), 34, W - 34), 15, `${milliers(Number(v.toPrecision(2)))} Hz`, 'middle', 'b cb'));
  return svg(W, H, o.join(''), 'Axe des fréquences');
}

/* ---------- Papier semi-logarithmique ---------- */
export type Papier = { debut: number; modules: number; f: number; g: number; cache?: boolean };
export function papier(W: number, p: Papier): string {
  const gx = 34, d = W - 18, h = 14, b = Math.round(Math.max(210, Math.min(280, W * 0.5))), H = b + 42;
  const X = (f: number) => gx + (d - gx) * ((Math.log10(f) - p.debut) / p.modules), Y = (g: number) => h + ((10 - g) / 50) * (b - h);
  const o: string[] = [];
  for (let g = 10; g >= -40; g -= 2) o.push(ligne(gx, Y(g), d, Y(g), `ph-grille${g % 10 ? '' : ' fort'}`));
  for (let g = 10; g >= -40; g -= 10) o.push(texte(gx - 6, Y(g) + 4, nombre(g), 'end', 'ph-num'));
  for (let k = 0; k < p.modules; k++) for (let n = 1; n < 10; n++) {
    const x = X(n * 10 ** (p.debut + k));
    o.push(ligne(x, h, x, b, n === 1 ? 'ph-axe' : 'ph-grille fort'));
    const large = (d - gx) / p.modules;
    if (n === 1 || n === 2 || n === 5 || (n === 3 && large > 110)) o.push(texte(x, b + 13, nombre(n), 'middle', 'ph-num'));
  }
  o.push(ligne(d, h, d, b, 'ph-axe'));
  for (let k = 0; k <= p.modules; k++) o.push(texte(borne(X(10 ** (p.debut + k)), gx + 8, W - 18), b + 32, milliers(10 ** (p.debut + k)), 'middle', 'b cc'));
  o.push(texte(gx + 4, h - 3, 'G (dB)', 'start', 'mu'));
  const x = X(p.f), y = Y(p.g);
  o.push(ligne(x, y, x, b, 'ph-tr b fin'), ligne(gx, y, x, y, 'ph-tr b fin'), `<circle class="ph-pt b" cx="${r(x)}" cy="${r(y)}" r="6.5"/>`);
  if (!p.cache) o.push(texte(x > W * 0.6 ? x - 11 : x + 11, y - 10, `${si(p.f, 'Hz', 2)} ; ${nombre(p.g)} dB`, x > W * 0.6 ? 'end' : 'start', 'b cb halo'));
  return svg(W, H, o.join(''), 'Papier semi-logarithmique');
}

/* ---------- Diagramme de Bode ---------- */
export type EtatBode = { type: Filtre; fc: number; f: number; asy: boolean };
export function bode(W: number, e: EtatBode): string {
  const gx = 36, d = W - 12, h1 = Math.round(Math.max(170, Math.min(230, W * 0.36))), h2 = Math.round(h1 * 0.72), y1 = 16, y2 = y1 + h1 + 26, H = y2 + h2 + 24;
  const X = (f: number) => gx + ((d - gx) * (Math.log10(f) - 1)) / 4;
  const G = (v: number) => y1 + ((10 - v) / 60) * h1;
  const haut = e.type === 'passe-haut', P = (a: number) => y2 + (((haut ? 100 : 10) - a) / 110) * h2;
  const o: string[] = [];
  for (let k = 1; k <= 4; k++) for (let n = 1; n < 10; n++) {
    const x = X(n * 10 ** k), c = `ph-grille${n === 1 ? ' fort' : ''}`;
    o.push(ligne(x, y1, x, y1 + h1, c), ligne(x, y2, x, y2 + h2, c));
  }
  for (let v = 10; v >= -50; v -= 10) o.push(ligne(gx, G(v), d, G(v), v === 0 ? 'ph-axe' : 'ph-grille fort'), v % 20 ? '' : texte(gx - 5, G(v) + 4, nombre(v), 'end', 'ph-num'));
  for (const a of haut ? [0, 45, 90] : [0, -45, -90]) o.push(ligne(gx, P(a), d, P(a), a === 0 ? 'ph-axe' : 'ph-grille fort'), texte(gx - 5, P(a) + 4, `${nombre(a)}°`, 'end', 'ph-num'));
  for (let k = 1; k <= 5; k++) o.push(texte(borne(X(10 ** k), gx + 4, W - 16), y2 + h2 + 16, k < 3 ? `${10 ** k}` : `${10 ** (k - 3)} k`, 'middle', 'ph-num'));
  o.push(texte(gx + 5, y1 - 4, 'Gain (dB)', 'start', 'mu'), texte(gx + 5, y2 - 5, 'Déphasage φ', 'start', 'mu'), texte(d, y2 - 5, 'f (Hz) →', 'end', 'mu'));
  const xc = X(e.fc);
  o.push(ligne(gx, G(-3.01), d, G(-3.01), 'ph-tir'), ligne(xc, y1, xc, y2 + h2, 'ph-tir'));
  if (e.asy) {
    // Pente : 20 dB par décade à partir de fc
    const bas = e.fc * 10 ** (-50 / 20), fin = e.fc * 10 ** (50 / 20);
    o.push(haut
      ? `<path class="ph-tr r fin" d="M${r(Math.max(gx, X(bas)))} ${r(G(Math.max(-50, dB(10 / e.fc))))}L${r(xc)} ${r(G(0))}H${d}"/>`
      : `<path class="ph-tr r fin" d="M${gx} ${r(G(0))}H${r(xc)}L${r(Math.min(d, X(fin)))} ${r(G(Math.max(-50, -dB(1e5 / e.fc))))}"/>`);
    o.push(haut ? texte(gx + 8, G(W < 420 ? 3.5 : -20), '+20 dB/décade', 'start', 'b cr halo') : texte(d - 4, G(W < 420 ? 3.5 : -14), '−20 dB/décade', 'end', 'b cr halo'));
  }
  const n = 180, F = (k: number) => 10 ** (1 + 4 * k);
  o.push(`<path class="ph-tr a" d="${trace(n, (k) => [X(F(k)), G(Math.max(-50, dB(filtre(e.type, F(k) / e.fc).g)))])}"/><path class="ph-tr a" d="${trace(n, (k) => [X(F(k)), P(deg(filtre(e.type, F(k) / e.fc).phi))])}"/>`);
  o.push(texte(gx + 5, G(-3.01) + 14, '−3 dB', 'start', 'b halo'), texte(xc + 6, y1 + h1 + 13, 'fc', 'start', 'b halo'));
  const q = filtre(e.type, e.f / e.fc), x = X(e.f);
  o.push(ligne(x, y1, x, y2 + h2, 'ph-tr b fin'), `<circle class="ph-pt b" cx="${r(x)}" cy="${r(G(Math.max(-50, dB(q.g))))}" r="7"/><circle class="ph-pt b" cx="${r(x)}" cy="${r(P(deg(q.phi)))}" r="7"/>`);
  return svg(W, H, o.join(''), 'Diagramme de Bode');
}
export function lireBode(e: EtatBode): [string, string][] {
  const q = filtre(e.type, e.f / e.fc);
  return [['f', si(e.f, 'Hz')], ['Vs/Ve', nombre(q.g, q.g < 0.1 ? 3 : 2)], ['Gain', `${nombre(dB(q.g), 1)} dB`], ['φ', `${nombre(deg(q.phi), 0)}° = ${nombre(q.phi)} rad`], ['Coupure fc', si(e.fc, 'Hz')]];
}

/* ---------- Spectre : un bâton par sinus (représentation fréquentielle) ---------- */
export type Raie = { f: number; a: number; nom?: string };
export function spectre(W: number, raies: Raie[], fmax: number, amax: number, unite = 'V'): string {
  const H = Math.round(Math.max(190, Math.min(240, W * 0.42))), gx = 30, dx = W - 12, haut = 30, bas = H - 34;
  const X = (f: number) => gx + (f / fmax) * (dx - gx - 8), Y = (a: number) => bas - (a / amax) * (bas - haut);
  const o = [ligne(gx, bas, dx, bas, 'ph-axe'), ligne(gx, bas, gx, 8, 'ph-axe'), texte(gx + 8, 16, `amplitude (${unite})`, 'start', 'mu'), texte(dx, bas + 28, 'f (Hz)', 'end', 'mu'), texte(gx, bas + 16, '0', 'middle', 'ph-num')];
  for (const rr of raies) {
    o.push(ligne(X(rr.f), bas, X(rr.f), Y(rr.a), 'ph-raie'), texte(X(rr.f), Y(rr.a) - 8, rr.nom ?? `${nombre(rr.a)} ${unite}`, 'middle', 'b halo'), texte(X(rr.f), bas + 16, nombre(rr.f), 'middle', 'ph-num'));
  }
  return svg(W, H, o.join(''), 'Spectre : un bâton par sinus');
}
