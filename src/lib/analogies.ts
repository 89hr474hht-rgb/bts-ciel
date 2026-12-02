/** Dessins des analogies de physique : hauteur d'eau, réservoir, balançoires. */
import { arrondi as r, cote, ligne, nombre, svg, texte } from './phys';

export function hauteur(a: number, b: number): string {
  const Y = (v: number) => 128 - v * 11, sol = Y(0), o: string[] = [];
  const cuve = (x: number, v: number, nom: string) => {
    o.push(`<rect class="eau" x="${x}" y="${r(Y(v))}" width="62" height="${r(Y(-5) - Y(v))}"/>`, ligne(x, Y(v), x + 62, Y(v), 'eau-l'), `<path class="cuve" d="M${x} 10V${Y(-5)}H${x + 62}V10"/>`);
    o.push(texte(x + 31, Y(v) - 7, `${nombre(v)} V`, 'middle', 'b ca halo'), texte(x + 31, 200, nom, 'middle', 'b'));
  };
  o.push(`<rect class="eau" x="106" y="166" width="88" height="16"/>`);
  cuve(46, a, 'Point A');
  cuve(192, b, 'Point B');
  o.push(`<path class="cuve" d="M108 166H192M108 182H192"/>`);
  o.push(ligne(8, sol, 338, sol, 'ph-tir'), texte(6, sol - 5, 'masse', 'start', 'b halo'), texte(6, sol + 14, '0 V', 'start', 'mu'));
  if (a !== b) {
    const s = a > b ? 1 : -1;
    o.push(ligne(108, Y(a), 300, Y(a), 'ph-tir'), ligne(254, Y(b), 300, Y(b), 'ph-tir'));
    if (Math.abs(a - b) >= 1.5) o.push(cote(290, Y(a), 290, Y(b), 'ph-cote b'));
    o.push(texte(297, Math.min(Math.max((Y(a) + Y(b)) / 2 + 4, 24), 176), `${nombre(a - b)} V`, 'start', 'b cb halo'));
    for (const k of [0, 1, 2]) { const x = 128 + k * 22; o.push(`<path d="M${x - 5 * s} 169l${10 * s} 5l${-10 * s} 5z" style="fill:var(--blue-11)"/>`); }
  }
  return svg(346, 208, o.join(''), 'Deux réservoirs à des hauteurs différentes');
}

export function reservoir(e: { src: number; h: number; d: number; c: number; amp: number | null }): string {
  const bas = 172, H = 150, Y = (v: number) => bas - v * H, o: string[] = [];
  const w = 24 * e.c, x = 190, dia = 5 + 5 * e.d;
  o.push(`<rect class="eau" x="30" y="${r(Y(e.src))}" width="70" height="${r(e.src * H)}"/>`, ligne(30, Y(e.src), 100, Y(e.src), 'eau-l'));
  o.push(`<rect class="eau" x="100" y="${r(bas - dia)}" width="${x - 100}" height="${dia}"/>`);
  o.push(`<rect class="eau" x="${x}" y="${r(Y(e.h))}" width="${w}" height="${r(e.h * H)}"/>`, ligne(x, Y(e.h), x + w, Y(e.h), 'eau-l'));
  o.push(`<path class="cuve" d="M100 ${r(bas - dia)}V12M30 12V${bas}H${x + w}V12M100 ${r(bas - dia)}H${x}V12"/>`);
  // Débit proportionnel à la différence de niveau
  const q = e.src - e.h, s = Math.sign(q);
  if (Math.abs(q) > 0.015) {
    const l = Math.min(56, Math.abs(q) * e.d * 34 + 8), x1 = 145 - (s * l) / 2, y = bas - dia / 2;
    o.push(`<path d="M${r(x1)} ${r(y)}h${r(s * l)}" style="stroke:var(--blue-11);stroke-width:3;fill:none"/><path d="M${r(x1 + s * (l + 7))} ${r(y)}l${-s * 8} -5v10z" style="fill:var(--blue-11)"/>`);
  }
  if (e.amp !== null) for (const k of [-1, 1]) o.push(ligne(x - 6, Y(0.5 + k * e.amp), x + w + 14, Y(0.5 + k * e.amp), 'ph-tr b fin'));
  o.push(texte(65, 190, 'entrée Ve', 'middle', 'b ca'), texte(145, bas - dia - 8, 'tuyau = R', 'middle', 'b'), texte(x + w / 2, 190, 'réservoir = C', 'middle', 'b'));
  o.push(`<circle class="ph-pt a" cx="30" cy="${r(Y(e.src))}" r="5"/><circle class="ph-pt b" cx="${x + w}" cy="${r(Y(e.h))}" r="5"/>`, texte(x + w + 9, Y(e.h) + (e.amp !== null ? 4 : 4), 'Vs', 'start', 'b cb halo'));
  return svg(340, 198, o.join(''), 'Deux réservoirs reliés par un tuyau');
}

export function balancoires(th: number, phi: number): string {
  const o: string[] = [];
  const une = (x: number, a: number, cls: string, nom: string) => {
    const L = 104, X = x + L * Math.sin(a), Y = 16 + L * Math.cos(a), nx = Math.cos(a), ny = -Math.sin(a);
    o.push(`<path class="cuve" d="M${x - 62} 16H${x + 62}M${x - 56} 16l-12 118M${x + 56} 16l12 118"/>`);
    o.push(`<path class="ph-tir" d="M${r(x - L * Math.sin(0.6))} ${r(16 + L * Math.cos(0.6))}A${L} ${L} 0 0 0 ${r(x + L * Math.sin(0.6))} ${r(16 + L * Math.cos(0.6))}"/>`);
    o.push(`<path class="ph-axe" d="M${r(x - 9)} 16L${r(X - 13 * nx)} ${r(Y - 13 * ny)}M${r(x + 9)} 16L${r(X + 13 * nx)} ${r(Y + 13 * ny)}"/>`);
    o.push(`<path class="ph-tr ${cls}" style="stroke-width:7" d="M${r(X - 17 * nx)} ${r(Y - 17 * ny)}L${r(X + 17 * nx)} ${r(Y + 17 * ny)}"/>`);
    o.push(texte(x, 154, nom, 'middle', `b ${cls === 'a' ? 'ca' : 'cb'}`));
  };
  une(90, 0.6 * Math.sin(th), 'a', 'Ve (référence)');
  une(252, 0.6 * Math.sin(th + (phi * Math.PI) / 180), 'b', 'Vs');
  return svg(342, 162, o.join(''), 'Deux balançoires');
}
