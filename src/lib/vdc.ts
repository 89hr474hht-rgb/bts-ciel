/**
 * Données de la page Mon espace (/vie-de-classe/) (compilation) : cours de l'EDT simplifiés pour la journée (haut de page) et les heures par matière,
 * éléments de « À venir » rangés par jour pour « Les semaines à venir ».
 */
import edt from '../data/edt.json';
import { aFaire, type Item } from './afaire';
import { isoJour, minutesParis, matiere, couleurCours, profDeListe, lundiDe, ajouterJours } from './utils';
import { MATIERES } from '../site.config';

type Brut = { debut: string; fin: string; matiere: string; salle?: string; groupe?: string; profs?: string; annule?: boolean; statut?: string };

export type CoursVdc = {
  /** Jour à Paris (AAAA-MM-JJ) */ j: string;
  /** Début et fin en minutes depuis minuit (Paris) */ d: number; f: number;
  /** Matière (nom court), clé, couleur Radix du cours (prof) */ m: string; k: string; c: string;
  s?: string; p?: string;
  /** Annulé / prof absent */ off?: 1;
  /** Remplacement ou changement */ r?: 1;
};

export function coursVdc(): CoursVdc[] {
  return (edt.cours as Brut[])
    .map((c) => {
      const d = new Date(c.debut), f = new Date(c.fin), m = matiere(c.matiere);
      const st = c.statut ?? '';
      const off = c.annule || /annul|absence/i.test(st);
      const r = !off && /rempla|d[ée]plac|modif|exceptionnel/i.test(st);
      const o: CoursVdc = { j: isoJour(d), d: minutesParis(d), f: minutesParis(f), m: m.court, k: m.cle, c: couleurCours(c.matiere, c.profs) };
      if (c.salle) o.s = c.salle;
      const p = profDeListe(c.profs)?.nom ?? c.profs?.split(',')[0]?.trim();
      if (p) o.p = p;
      if (off) o.off = 1;
      if (r) o.r = 1;
      return o;
    })
    .sort((a, b) => a.j.localeCompare(b.j) || a.d - b.d);
}

/** Heures de cours par matière, semaine par semaine (cours annulés exclus). */
export function heuresParSemaine(cours = coursVdc()) {
  const lundis = [...new Set(cours.map((c) => lundiDe(c.j)))].sort();
  const couleur = (k: string) => (MATIERES as readonly { cle: string; couleur: string }[]).find((x) => x.cle === k)?.couleur ?? 'sand';
  const toutes = [...new Map(cours.map((c) => [c.k, { k: c.k, m: c.m, c: couleur(c.k) }])).values()];
  return {
    matieres: toutes,
    semaines: lundis.map((l) => {
      const cs = cours.filter((c) => lundiDe(c.j) === l);
      const min = new Map<string, number>();
      for (const c of cs) if (!c.off) min.set(c.k, (min.get(c.k) ?? 0) + (c.f - c.d));
      return {
        lundi: l,
        total: [...min.values()].reduce((a, b) => a + b, 0),
        parMatiere: Object.fromEntries(min),
        annules: cs.filter((c) => c.off).length,
        rempl: cs.filter((c) => c.r).length,
      };
    }),
  };
}

const POIDS: Record<Item['type'], number> = { controle: 3, oral: 3, devoir: 1.5, rappel: 0.5, info: 0.5 };
/** Niveau de charge d'un jour (0 à 4) */
export const niveau = (items: Item[]) => {
  const p = items.reduce((n, i) => n + POIDS[i.type], 0);
  return p === 0 ? 0 : p <= 1.5 ? 1 : p <= 3 ? 2 : p <= 4.5 ? 3 : 4;
};

/** Semaines du relief : de la semaine en cours (au build) à la dernière échéance, entre 4 et 8 semaines. */
export async function relief(aujourdhui = isoJour(new Date())) {
  const items = (await aFaire()).filter((i) => i.jour >= lundiDe(aujourdhui));
  const depart = lundiDe(aujourdhui);
  const dernier = items.length ? lundiDe(items[items.length - 1].jour) : depart;
  const nb = Math.min(8, Math.max(4, Math.round((Date.parse(dernier) - Date.parse(depart)) / 6048e5) + 1));
  const samedi = items.some((i) => new Date(i.jour + 'T12:00:00Z').getUTCDay() === 6);
  const semaines = Array.from({ length: nb }, (_, s) => {
    const lundi = ajouterJours(depart, s * 7);
    return {
      lundi,
      jours: Array.from({ length: samedi ? 6 : 5 }, (_, i) => {
        const j = ajouterJours(lundi, i);
        const its = items.filter((x) => x.jour === j);
        return { j, items: its, niveau: niveau(its) };
      }),
    };
  });
  const fin = ajouterJours(depart, nb * 7);
  return { semaines, samedi, horsRelief: items.filter((i) => i.jour >= fin).length };
}
