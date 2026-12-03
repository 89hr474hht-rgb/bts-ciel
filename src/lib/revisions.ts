/**
 * Révisions espacées, enregistrées sur l'appareil (localStorage, rien n'est envoyé).
 *
 * Chaque question déjà vue a une « boîte » : une erreur la remet en boîte 0 (à revoir le lendemain),
 * une bonne réponse la fait monter d'une boîte (intervalle plus long). Les intervalles sont réglables
 * (page S'entraîner) : c'est un point de départ pratique, pas une règle scientifique universelle.
 */
export type Fiche = { boite: number; prochaine: number; vues: number; erreurs: number; derniere: number };
export type Fiches = Record<string, Fiche>; // clé : « <id du cours>/<id de la question> »

const CLE = 'bts-ciel:revisions';
const CLE_REGLAGES = 'bts-ciel:revisions-reglages';
export const INTERVALLES_DEFAUT = [1, 3, 7, 14, 30];
const JOUR = 86400000;

const lireJson = (cle: string) => {
  try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; }
};

export function intervalles(): number[] {
  const r = lireJson(CLE_REGLAGES);
  return Array.isArray(r) && r.length && r.every((x) => Number.isFinite(x) && x > 0 && x <= 365) ? r.map(Number) : INTERVALLES_DEFAUT;
}
export function reglerIntervalles(jours: number[] | null) {
  if (!jours) localStorage.removeItem(CLE_REGLAGES);
  else localStorage.setItem(CLE_REGLAGES, JSON.stringify(jours));
}

export function fiches(): Fiches {
  const f = lireJson(CLE);
  if (!f || typeof f !== 'object') return {};
  const propre: Fiches = {};
  for (const [k, v] of Object.entries<any>(f)) {
    if (typeof k !== 'string' || !v) continue;
    propre[k] = { boite: Number(v.boite) || 0, prochaine: Number(v.prochaine) || 0, vues: Number(v.vues) || 0, erreurs: Number(v.erreurs) || 0, derniere: Number(v.derniere) || 0 };
  }
  return propre;
}

/** Début du jour local (les révisions « du jour » sont dues dès minuit). */
const minuit = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function noter(cours: string, question: string, juste: boolean, maintenant = Date.now()) {
  const f = fiches();
  const cle = `${cours}/${question}`;
  const a = f[cle] ?? { boite: 0, prochaine: 0, vues: 0, erreurs: 0, derniere: 0 };
  const iv = intervalles();
  const boite = juste ? Math.min(a.boite + (a.vues ? 1 : 0), iv.length - 1) : 0;
  f[cle] = {
    boite,
    prochaine: minuit(maintenant) + iv[boite] * JOUR,
    vues: a.vues + 1,
    erreurs: a.erreurs + (juste ? 0 : 1),
    derniere: maintenant,
  };
  localStorage.setItem(CLE, JSON.stringify(f));
}

/** Questions à revoir aujourd'hui (pour un cours, ou toutes) : déjà vues, échéance passée. */
export function aRevoir(cours?: string, maintenant = Date.now()): string[] {
  const f = fiches();
  return Object.entries(f)
    .filter(([k, v]) => (!cours || k.startsWith(cours + '/')) && v.prochaine <= maintenant)
    .sort((a, b) => a[1].boite - b[1].boite || a[1].prochaine - b[1].prochaine)
    .map(([k]) => k);
}

/** Résumé par cours : nombre de questions dues aujourd'hui, et prochaine échéance. */
export function parCours(maintenant = Date.now()) {
  const r: Record<string, { dues: number; vues: number; prochaine: number }> = {};
  for (const [k, v] of Object.entries(fiches())) {
    const cours = k.slice(0, k.indexOf('/'));
    r[cours] ??= { dues: 0, vues: 0, prochaine: Infinity };
    r[cours].vues++;
    if (v.prochaine <= maintenant) r[cours].dues++;
    else r[cours].prochaine = Math.min(r[cours].prochaine, v.prochaine);
  }
  return r;
}

export function effacerTout() {
  localStorage.removeItem(CLE);
}
