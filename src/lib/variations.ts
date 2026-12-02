/**
 * Tableau de signes / de variations.
 * - x : valeurs (LaTeX) de la première ligne
 * - lignes : soit { nom, signe: [...] } avec 2n−1 cases (valeur, intervalle, valeur…) : '' | '0' | '||' | '+' | '-' | 'h' (hachuré)
 *            soit { nom, var: [...] } avec n cases : 'h:1' (haut), 'b:-3' (bas), 'm:0' (milieu, sur la flèche),
 *            '||' = double barre : 'b:-\\infty||h:+\\infty' (limite à gauche || limite à droite), 'x' = rien
 */
import { tex } from './maths';

export type Ligne = { nom: string; signe?: string[]; var?: string[] };
export type Tableau = { x: string[]; lignes: Ligne[]; col?: number };

const NOM = 74, HX = 42, HS = 40, HV = 112;

let compteur = 0;

export function tableau(t: Tableau): string {
  const n = t.x.length;
  // Identifiants propres à chaque tableau : un repère défini dans un bloc masqué ne s'affiche pas
  const id = 'tv' + [...JSON.stringify(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36) + (compteur++).toString(36);
  const col = t.col ?? (n <= 3 ? 104 : n <= 4 ? 100 : 88);
  const bord = 40; // demi-marge aux extrémités
  const X = (i: number) => NOM + bord + i * col;
  const W = NOM + 2 * bord + (n - 1) * col;
  let y = HX;
  const svg: string[] = [], lab: string[] = [];
  const mettre = (x: number, yy: number, src: string, cl = '') => lab.push(`<span class="tv-l ${cl}" style="left:${x}px;top:${yy}px">${tex(src)}</span>`);
  const barre = (x: number, a: number, b: number) => svg.push(`<line class="tv-b" x1="${x - 2}" x2="${x - 2}" y1="${a}" y2="${b}"/><line class="tv-b" x1="${x + 2}" x2="${x + 2}" y1="${a}" y2="${b}"/>`);
  mettre(NOM / 2, HX / 2, 'x');
  t.x.forEach((v, i) => mettre(X(i), HX / 2, v));
  for (const l of t.lignes) {
    const h = l.signe ? HS : HV;
    svg.push(`<line class="tv-t" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`);
    mettre(NOM / 2, y + h / 2, l.nom);
    if (l.signe) {
      if (l.signe.length !== 2 * n - 1) throw new Error(`Tableau « ${l.nom} » : ${l.signe.length} cases de signe au lieu de ${2 * n - 1}`);
      l.signe.forEach((s, k) => {
        const x = X(k / 2);
        if (!s) return;
        if (s === '||') return barre(x, y, y + h);
        if (s === 'h') { svg.push(`<rect class="tv-h" fill="url(#${id}h)" x="${X((k - 1) / 2) + 2}" y="${y}" width="${col - 4}" height="${h}"/>`); return; }
        if (k % 2 === 0) svg.push(`<line class="tv-z" x1="${x}" x2="${x}" y1="${y}" y2="${y + h}"/>`);
        mettre(x, y + h / 2, s, k % 2 ? (s === '+' ? 'plus' : s === '-' ? 'moins' : '') : 'zero');
      });
    } else if (l.var) {
      if (l.var.length !== n) throw new Error(`Tableau « ${l.nom} » : ${l.var.length} valeurs au lieu de ${n}`);
      const niv = (p: string) => y + (p === 'h' ? 20 : p === 'b' ? h - 20 : h / 2);
      type P = { x: number; y: number };
      let avant: P | null = null;
      const pose = (x: number, s: string, decale: number): P => {
        const [p, ...reste] = s.split(':');
        const v = reste.join(':');
        mettre(x + decale, niv(p), v);
        return { x: x + decale, y: niv(p) };
      };
      const fleche = (a: P, b: P) => {
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
        const m = Math.abs(dy) < 4 ? 26 : 25;
        const u = dx / L, w = dy / L;
        svg.push(`<line class="tv-f" x1="${(a.x + u * m).toFixed(1)}" y1="${(a.y + w * m).toFixed(1)}" x2="${(b.x - u * m).toFixed(1)}" y2="${(b.y - w * m).toFixed(1)}" marker-end="url(#${id}f)"/>`);
      };
      l.var.forEach((s, i) => {
        const x = X(i);
        if (s === 'x') { avant = null; return; }
        if (s.includes('||')) {
          const [g, d] = s.split('||');
          barre(x, y, y + h);
          if (g) { const p = pose(x, g, -30); if (avant) fleche(avant, p); }
          avant = d ? pose(x, d, 30) : null;
          return;
        }
        if (s.startsWith('m:')) { // valeur lue sur la flèche
          mettre(x, y + h / 2, s.slice(2), 'mil');
          return;
        }
        const p = pose(x, s, 0);
        if (avant) fleche(avant, p);
        avant = p;
      });
    }
    y += h;
  }
  const def = `<defs><marker id="${id}f" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z"/></marker><pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7"/></pattern></defs>`;
  return `<div class="tv-scroll" tabindex="0" role="group" aria-label="Tableau"><div class="tv" style="width:${W}px;height:${y}px"><svg viewBox="0 0 ${W} ${y}" width="${W}" height="${y}" aria-hidden="true">${def}<rect class="tv-c" x=".5" y=".5" width="${W - 1}" height="${y - 1}" rx="8"/><line class="tv-t" x1="${NOM}" x2="${NOM}" y1="0" y2="${y}"/>${svg.join('')}</svg>${lab.join('')}</div></div>`;
}
