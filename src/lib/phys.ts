/** Outils communs aux figures de physique (nombres, unités, signaux, filtre RC, animation). */
export { nombre } from './graphe';

export const DEUXPI = 2 * Math.PI;
export const arrondi = (n: number) => Math.round(n * 100) / 100;
export const borne = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 0.00154 → « 1,54 ms » */
export function si(v: number, unite: string, chiffres = 3): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a < 1e-13) return `0 ${unite}`;
  const P: [number, string][] = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
  const [k, p] = P.find(([x]) => a >= x * 0.99949) ?? P[P.length - 1];
  return `${String(Number((v / k).toPrecision(chiffres))).replace('.', ',').replace('-', '−')} ${p}${unite}`;
}

export type Forme = 'sinus' | 'carre' | 'triangle';
export function onde(forme: Forme, theta: number): number {
  const s = Math.sin(theta);
  return forme === 'sinus' ? s : forme === 'carre' ? (s >= 0 ? 1 : -1) : (2 / Math.PI) * Math.asin(s);
}

export type Filtre = 'passe-bas' | 'passe-haut';
/** Filtre RC à la fréquence réduite x = f / fc : rapport Vs/Ve et déphasage (rad) */
export function filtre(type: Filtre, x: number): { g: number; phi: number } {
  const d = Math.sqrt(1 + x * x);
  return type === 'passe-bas' ? { g: 1 / d, phi: -Math.atan(x) } : { g: x / d, phi: Math.atan2(1, x) };
}
export const dB = (g: number) => 20 * Math.log10(g);
export const deg = (rad: number) => (rad * 180) / Math.PI;

/** Moins d'animations demandées, ou page ouverte pour en faire un PDF (?pdf=…) */
export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('pdf');

/** Appelle `maj(largeur)` au départ puis à chaque changement de largeur (jamais quand la vue est cachée). */
export function surLargeur(zone: HTMLElement, maj: (w: number) => void) {
  let avant = 0;
  const lire = () => {
    const w = Math.round(zone.clientWidth);
    if (w && w !== avant) maj((avant = w));
  };
  new ResizeObserver(lire).observe(zone);
  lire();
}

/** Boucle d'animation : tourne seulement si la figure est visible à l'écran et en marche. */
export function animer(root: HTMLElement, pas: (dt: number) => void) {
  let visible = false, marche = false, id = 0, avant = 0;
  const boucle = (t: number) => {
    id = 0;
    if (!root.isConnected) return io.disconnect();
    const dt = avant ? Math.min(0.05, (t - avant) / 1000) : 0;
    avant = t;
    pas(dt);
    lancer();
  };
  const lancer = () => { if (visible && marche && !id) id = requestAnimationFrame(boucle); };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) lancer();
    else if (id) { cancelAnimationFrame(id); id = 0; avant = 0; }
  });
  io.observe(root);
  return {
    get marche() { return marche; },
    set(v: boolean) {
      marche = v;
      if (v) { avant = 0; lancer(); } else if (id) { cancelAnimationFrame(id); id = 0; }
    },
  };
}

/** Bouton marche / pause ; à l'arrêt si l'appareil demande moins d'animations. */
export function boutonPause(root: HTMLElement, anim: ReturnType<typeof animer>, quand?: (marche: boolean) => void) {
  const b = root.querySelector<HTMLButtonElement>('[data-pause]');
  const poser = (v: boolean) => {
    anim.set(v);
    root.classList.toggle('en-pause', !v);
    if (b) { b.setAttribute('aria-pressed', String(!v)); b.textContent = v ? 'Pause' : 'Lecture'; }
    quand?.(v);
  };
  b?.addEventListener('click', () => poser(!anim.marche));
  poser(!mouvementReduit());
  return poser;
}

/** Groupe de boutons à choix unique : data-choix="groupe" data-val="…" */
export function choix(root: HTMLElement, groupe: string, quand: (val: string) => void) {
  const bs = [...root.querySelectorAll<HTMLButtonElement>(`[data-choix="${groupe}"]`)];
  const poser = (val: string) => bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
  bs.forEach((b) => b.addEventListener('click', () => { poser(b.dataset.val!); quand(b.dataset.val!); }));
  return poser;
}

/** Courbe en pixels : n points, f renvoie [x, y] */
export function trace(n: number, f: (k: number) => [number, number]): string {
  let d = '';
  for (let k = 0; k <= n; k++) {
    const [x, y] = f(k / n);
    d += `${k ? 'L' : 'M'}${arrondi(x)} ${arrondi(y)}`;
  }
  return d;
}
/** Double flèche de cote horizontale ou verticale */
export function cote(x1: number, y1: number, x2: number, y2: number, cls = 'ph-cote'): string {
  const h = Math.abs(y1 - y2) < 0.5;
  const t = (x: number, y: number, s: number) => (h ? `M${arrondi(x)} ${arrondi(y)}l${6 * s} -3.5v7z` : `M${arrondi(x)} ${arrondi(y)}l-3.5 ${6 * s}h7z`);
  const s = h ? Math.sign(x2 - x1) : Math.sign(y2 - y1);
  return `<g class="${cls}"><line x1="${arrondi(x1)}" y1="${arrondi(y1)}" x2="${arrondi(x2)}" y2="${arrondi(y2)}"/><path d="${t(x1, y1, s)}${t(x2, y2, -s)}"/></g>`;
}
export const texte = (x: number, y: number, t: string, ancre = 'middle', cls = '') =>
  `<text x="${arrondi(x)}" y="${arrondi(y)}" text-anchor="${ancre}"${cls ? ` class="${cls}"` : ''}>${t}</text>`;
export const ligne = (x1: number, y1: number, x2: number, y2: number, cls: string) =>
  `<line class="${cls}" x1="${arrondi(x1)}" y1="${arrondi(y1)}" x2="${arrondi(x2)}" y2="${arrondi(y2)}"/>`;
export const svg = (W: number, H: number, corps: string, label: string) =>
  `<svg class="ph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${corps}</svg>`;
