/** Schéma RC animé et ses courbes (build + navigateur). */
import { arrondi as r, borne, filtre, ligne, nombre, svg, texte, trace, DEUXPI, type Filtre } from './phys';

export type ModeRC = 'charge' | Filtre;
export type EtatRC = {
  mode: ModeRC;
  /** tension du condensateur / tension maximale (−1 à 1) */
  u: number;
  /** tension aux bornes de R / tension maximale */
  ur: number;
  /** sens du montage en mode charge */
  charge?: boolean;
  ve?: string; vs?: string;
};

type P = [number, number];
const BOUCLES: Record<string, P[]> = {
  sinus: [[40, 105], [40, 30], [250, 30], [250, 190], [40, 190], [40, 105]],
  charge: [[34, 110], [34, 30], [250, 30], [250, 190], [34, 190], [34, 110]],
  decharge: [[84, 110], [84, 54], [108, 30], [250, 30], [250, 190], [84, 190], [84, 110]],
};
const longueurs = (p: P[]) => p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1]));
function point(p: P[], L: number[], s: number): P {
  for (let i = 0; i < L.length; i++) {
    if (s <= L[i]) { const k = s / L[i]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]; }
    s -= L[i];
  }
  return p[0];
}

/** Condensateur : plaques, niveau de remplissage, signes + et − */
function condo(x: number, y: number, vertical: boolean, u: number): string {
  // vertical = courant vertical, plaques horizontales
  const g = 15, l = 27, n = Math.round(Math.abs(u) * 5), o: string[] = [];
  const f = Math.abs(u) * 2 * g;
  o.push(vertical ? `<rect x="${x - l}" y="${r(y + g - f)}" width="${2 * l}" height="${r(f)}" class="rc-plein"/>` : `<rect x="${r(x + g - f)}" y="${y - l}" width="${r(f)}" height="${2 * l}" class="rc-plein"/>`);
  o.push(vertical
    ? `<path class="rc-plaque" d="M${x - l} ${y - g}h${2 * l}M${x - l} ${y + g}h${2 * l}"/>`
    : `<path class="rc-plaque" d="M${x - g} ${y - l}v${2 * l}M${x + g} ${y - l}v${2 * l}"/>`);
  for (let k = 0; k < n; k++) {
    const d = (k - (n - 1) / 2) * 11, [p, m] = u > 0 ? ['+', '−'] : ['−', '+'];
    o.push(vertical
      ? texte(x + d, y - g - 5, p, 'middle', 'rc-sg') + texte(x + d, y + g + 13, m, 'middle', 'rc-sg')
      : texte(x - g - 8, y + d + 4, p, 'middle', 'rc-sg') + texte(x + g + 8, y + d + 4, m, 'middle', 'rc-sg'));
  }
  return o.join('');
}

export function schema(e: EtatRC): string {
  const o: string[] = [], haut = e.mode === 'passe-haut', ch = e.mode === 'charge';
  const fil = (d: string) => o.push(`<path class="ph-fil" d="${d}"/>`);
  if (ch) {
    fil(`M34 101V30H78M108 30H250V190H34V119M84 190V54`);
    o.push(`<path class="rc-plaque" d="M20 101h28"/><path class="rc-plaque" style="stroke-width:5" d="M27 119h14"/>`, texte(14, 114, 'E', 'middle', 'b'));
    o.push(ligne(108, 30, e.charge ? 80 : 88, e.charge ? 30 : 50, 'rc-inter'), `<circle class="ph-pt n" cx="108" cy="30" r="4.5"/><circle class="ph-pt n" cx="78" cy="30" r="4"/><circle class="ph-pt n" cx="84" cy="54" r="4"/>`);
  } else {
    fil('M40 85V30H250V190H40V125');
    o.push('<circle class="ph-corps-c" cx="40" cy="105" r="20"/><path class="ph-tr a" style="stroke-width:2" d="M28 105q6 -14 12 0t12 0"/>');
    o.push(`<path class="rc-fleche" d="M78 150V66"/><path class="rc-tete" d="M78 58l-4 10h8z"/>`, texte(86, 112, 'Ve', 'start', 'b ca'));
  }
  fil('M145 190v10M133 200h24M137 205h16M141 210h8');
  // Branche du haut et branche de droite
  if (haut) {
    o.push(`<rect x="140" y="14" width="30" height="32" class="rc-vide"/>`, condo(155, 30, false, e.u), `<rect class="ph-corps-c" x="238" y="80" width="24" height="60" rx="2"/>`, texte(186, 18, 'C', 'start', 'b'), texte(224, 114, 'R', 'end', 'b'));
  } else {
    const rx = ch ? 140 : 125;
    o.push(`<rect class="ph-corps-c" x="${rx}" y="18" width="60" height="24" rx="2"/>`, texte(rx + 30, 60, 'R', 'middle', 'b'), `<rect x="234" y="96" width="32" height="28" class="rc-vide"/>`, condo(250, 110, true, e.u), texte(212, 114, 'C', 'end', 'b'));
  }
  o.push(`<path class="rc-fleche b" d="M286 150V72"/><path class="rc-tete b" d="M286 64l-4 10h8z"/>`, texte(293, 106, ch ? 'uC' : 'Vs', 'start', 'b cb'));
  if (e.vs) o.push(texte(293, 122, e.vs, 'start', 'cb rc-val'));
  if (e.ve) o.push(texte(86, 128, e.ve, 'start', 'ca rc-val'));
  // Charges : elles avancent quand le condensateur se remplit, reculent quand il se vide
  const p = BOUCLES[ch ? (e.charge ? 'charge' : 'decharge') : 'sinus'], L = longueurs(p), T = L.reduce((a, b) => a + b, 0), n = Math.floor(T / 19);
  for (let k = 0; k < n; k++) {
    const [x, y] = point(p, L, ((((k * T) / n + e.u * 70) % T) + T) % T);
    const cache = haut ? Math.abs(y - 30) < 2 && Math.abs(x - 155) < 17 : Math.abs(x - 250) < 2 && Math.abs(y - 110) < 17;
    if (!cache) o.push(`<circle class="rc-q" cx="${r(x)}" cy="${r(y)}" r="3.1"/>`);
  }
  // Courant : flèche d'autant plus longue que le courant est fort
  const i = borne(e.ur * 44, -44, 44), xi = 205;
  if (Math.abs(i) > 3) o.push(`<path class="rc-i" d="M${xi} 10h${r(i)}"/><path class="rc-it" d="M${r(xi + i + Math.sign(i) * 8)} 10l${-Math.sign(i) * 9} -4.5v9z"/>`);
  o.push(texte(xi, 5 + 20, Math.abs(i) > 3 ? '' : 'i ≈ 0', 'middle', 'mu'));
  return svg(344, 214, o.join(''), 'Schéma du circuit RC');
}

/** Courbe de charge / décharge : u(t) = cible + (u0 − cible) e^(−t/τ), t en multiples de τ */
export function courbeCharge(W: number, E: number, u0: number, charge: boolean, x: number): string {
  const H = 176, gx = 34, d = W - 14, b = H - 26, h = 14, X = (k: number) => gx + (k / 5.5) * (d - gx), Y = (u: number) => b - (u / E) * (b - h);
  const c = charge ? E : 0, u = (k: number) => c + (u0 - c) * Math.exp(-k);
  const o = [ligne(gx, b, d, b, 'ph-axe'), ligne(gx, h - 8, gx, b, 'ph-axe'), ligne(gx, Y(E), d, Y(E), 'ph-tir'), texte(gx - 5, Y(E) + 4, 'E', 'end', 'ph-num'), texte(gx - 5, b + 4, '0', 'end', 'ph-num')];
  for (let k = 1; k <= 5; k++) o.push(ligne(X(k), h, X(k), b, 'ph-grille'), texte(X(k), b + 16, k === 1 ? 'τ' : `${k}τ`, 'middle', 'ph-num'));
  o.push(`<path class="ph-tr b pale" d="${trace(120, (k) => [X(k * 5.5), Y(u(k * 5.5))])}"/><path class="ph-tr b" d="${trace(120, (k) => [X(k * x), Y(u(k * x))])}"/>`);
  o.push(ligne(X(1), Y(u(1)), X(1), b, 'ph-tir'), ligne(gx, Y(u(1)), X(1), Y(u(1)), 'ph-tir'), `<circle class="ph-pt n" cx="${r(X(1))}" cy="${r(Y(u(1)))}" r="4"/>`);
  o.push(texte(X(1) + 8, Y(u(1)) + (charge ? 14 : -6), `${charge ? '63' : '37'} % après τ`, 'start', 'b halo'));
  o.push(`<circle class="ph-pt b" cx="${r(X(x))}" cy="${r(Y(u(x)))}" r="7"/>`);
  return svg(W, H, o.join(''), 'Tension du condensateur en fonction du temps');
}

/** Ve et Vs qui défilent : le bord droit est l'instant présent. x = f/fc, th = phase actuelle */
export function courbeSinus(W: number, type: Filtre, x: number, th: number): string {
  const H = 168, d = W - 12, m = H / 2, A = m - 16, q = filtre(type, x);
  // 6 s d'animation à l'écran, 2 s par période à la fréquence de coupure
  const ph = (k: number) => th - DEUXPI * (x / 2) * 6 * (1 - k);
  const n = Math.max(160, Math.round(W * 0.8));
  const c = (g: number, p: number) => trace(n, (k) => [k * d, m - A * g * Math.sin(ph(k) + p)]);
  return svg(W, H, [ligne(0, m, W, m, 'ph-axe'), ligne(d, 4, d, H - 4, 'ph-tir'),
    ligne(0, m - A * q.g, d, m - A * q.g, 'ph-tr b fin pale'),
    `<path class="ph-tr a" d="${c(1, 0)}"/><path class="ph-tr b" d="${c(q.g, q.phi)}"/>`,
    `<circle class="ph-pt a" cx="${r(d)}" cy="${r(m - A * Math.sin(th))}" r="6"/><circle class="ph-pt b" cx="${r(d)}" cy="${r(m - A * q.g * Math.sin(th + q.phi))}" r="6"/>`,
    texte(d - 8, H - 4, 'maintenant', 'end', 'mu')].join(''), 'Ve et Vs en fonction du temps');
}

export const phraseFreq = (type: Filtre, x: number) => {
  const bas = type === 'passe-bas';
  if (x < 0.5) return bas ? '<b>Basse fréquence.</b> Ve change lentement : le condensateur a tout le temps de se remplir, Vs suit Ve.' : '<b>Basse fréquence.</b> Le condensateur a le temps de se remplir et prend presque toute la tension : il reste peu pour R.';
  if (x <= 1.6) return bas ? '<b>Près de la coupure.</b> Le condensateur commence à manquer de temps : Vs est plus petite et en retard.' : '<b>Près de la coupure.</b> Le condensateur commence à manquer de temps : R récupère une bonne part de la tension, en avance.';
  return bas ? '<b>Haute fréquence.</b> À peine rempli, déjà vidé : le condensateur n\'a pas le temps, Vs reste toute petite et très en retard.' : '<b>Haute fréquence.</b> Le condensateur n\'a pas le temps de se charger : sa tension reste presque nulle, R reçoit presque tout Ve.';
};
export const etatSinus = (type: Filtre, x: number, th: number): EtatRC => {
  const lp = filtre('passe-bas', x), hp = filtre('passe-haut', x);
  return { mode: type, u: lp.g * Math.sin(th + lp.phi), ur: hp.g * Math.sin(th + hp.phi), ve: `${nombre(4 * Math.sin(th), 1)} V`, vs: `${nombre(4 * (type === 'passe-bas' ? lp.g * Math.sin(th + lp.phi) : hp.g * Math.sin(th + hp.phi)), 1)} V` };
};
