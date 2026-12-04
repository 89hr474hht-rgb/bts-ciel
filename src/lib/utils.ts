import { getCollection } from 'astro:content';
import { statSync } from 'node:fs';
import { SITE, SECTIONS, MATIERES, PROFS, DISCIPLINES, type SectionKey, type Discipline } from '../site.config';
import edtDonnees from '../data/edt.json';

const TZ = SITE.fuseau;

/** Lien interne qui tient compte du sous-dossier GitHub Pages. */
export function url(chemin = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : import.meta.env.BASE_URL + '/';
  return base + chemin.replace(/^\//, '');
}

export function fichierUrl(chemin: string): string {
  if (/^https?:\/\//.test(chemin)) return chemin;
  return url('fichiers/' + chemin.replace(/^\/?(fichiers\/)?/, ''));
}

/** Taille lisible d'un fichier de public/fichiers ("1,2 Mo"), ou null. */
export function tailleFichier(chemin: string): string | null {
  if (/^https?:\/\//.test(chemin)) return null;
  try {
    const o = statSync(`public/fichiers/${chemin.replace(/^\/?(fichiers\/)?/, '')}`).size;
    if (o < 1024) return `${o} o`;
    if (o < 1024 ** 2) return `${Math.round(o / 1024)} Ko`;
    return `${(o / 1024 ** 2).toFixed(1).replace('.', ',')} Mo`;
  } catch {
    return null; // les .zip sont générés au build : la taille sera connue après
  }
}

export function extension(chemin: string) {
  return (chemin.split('.').pop() ?? '').toLowerCase();
}

export function fmt(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, ...opts }).format(d);
}

/** "2026-12-01" (jour à Paris) */
export function isoJour(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
}

/** Minutes depuis minuit, heure de Paris. */
export function minutesParis(d: Date): number {
  const [h, m] = fmt(d, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
  return h * 60 + m;
}

export function heure(d: Date): string {
  return fmt(d, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(':', 'h');
}

export function lundiDe(iso: string): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function ajouterJours(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function libelleJour(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return fmt(new Date(iso + 'T12:00:00Z'), opts);
}

// --- Matières ------------------------------------------------------------------
const normaliser = (s = '') =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();

const INDEX = new Map<string, (typeof MATIERES)[number]>();
for (const m of MATIERES) {
  INDEX.set(normaliser(m.nom), m);
  for (const a of m.alias) INDEX.set(normaliser(a), m);
}

export type Matiere = { cle: string; nom: string; court: string; couleur: string };

/** Nom propre + couleur d'une matière, quel que soit le nom d'origine (Pronote, .md…). */
export function matiere(nom = ''): Matiere {
  const m = INDEX.get(normaliser(nom));
  if (m) return { cle: m.cle, nom: m.nom, court: m.court, couleur: m.couleur };
  const propre = nom.charAt(0).toUpperCase() + nom.slice(1).toLowerCase();
  return { cle: normaliser(nom) || 'autre', nom: propre || 'Autre', court: propre || 'Autre', couleur: 'sand' };
}

/** Variables CSS d'une couleur Radix (--m3… alpha, --s3… pleines). */
export function styleCouleur(c: string): string {
  return [
    `--m3:var(--${c}-a3)`, `--m4:var(--${c}-a4)`, `--m6:var(--${c}-a6)`, `--m9:var(--${c}-9)`, `--m11:var(--${c}-11)`,
    `--s3:var(--${c}-3)`, `--s4:var(--${c}-4)`, `--s6:var(--${c}-6)`, `--s7:var(--${c}-7)`, `--s12:var(--${c}-12)`,
  ].join(';');
}

/** Variables CSS pour colorer un élément selon sa matière. */
export function styleMatiere(nom = ''): string {
  return styleCouleur(matiere(nom).couleur);
}

// --- Profs ---------------------------------------------------------------------
export type Prof = (typeof PROFS)[number];

/** Retrouve un prof par sa clé (« de-cecco ») ou son nom Pronote (« DE CECCO E. »). */
export function prof(valeur = ''): Prof | undefined {
  const v = normaliser(valeur);
  return PROFS.find((p) => p.cle === valeur || normaliser(p.pronote) === v || normaliser(p.nom) === v);
}

/** Premier prof connu dans une liste Pronote (« LEROY J., KYTE R. »). */
export function profDeListe(liste = ''): Prof | undefined {
  for (const nom of liste.split(',')) {
    const p = prof(nom.trim());
    if (p) return p;
  }
}

/**
 * Nom(s) de prof à afficher, depuis une clé (« salamat ») ou une liste Pronote
 * (« LEROY J., KYTE R. ») → « J. Leroy, R. Kyte ».
 */
export function nomsProfs(valeur?: string): string | undefined {
  if (!valeur) return undefined;
  const parCle = prof(valeur);
  if (parCle) return parCle.nom;
  return valeur
    .split(',')
    // Pronote ajoute parfois la civilité : « M. SALAMAT A. », « Mme DUPONT C. »
    .map((n) => n.trim().replace(/^(M\.|Mme|Mlle|Mr)\s+/i, ''))
    .filter(Boolean)
    .map((n) => {
      const p = prof(n);
      if (p) return p.nom;
      // « NEOU B. » → « B. Neou »
      const m = n.match(/^(.+?)\s+([A-Z]\.)$/);
      const nom = (m ? m[1] : n).toLowerCase().replace(/(^|[\s-])\p{L}/gu, (x) => x.toUpperCase());
      return m ? `${m[2]} ${nom}` : nom;
    })
    .join(', ');
}

/** Prof d'un devoir Pronote : celui fourni par la synchro, sinon le dernier cours de la matière avant la date limite. */
export function profDuDevoir(d: { matiere: string; pour: string; profs?: string }): string | undefined {
  if (d.profs) return nomsProfs(d.profs);
  const avant = (edtDonnees.cours as any[])
    .filter((c) => c.matiere === d.matiere && c.profs && c.debut < d.pour)
    .sort((a, b) => b.debut.localeCompare(a.debut));
  return nomsProfs(avant[0]?.profs);
}

/** Couleur d'un cours de l'EDT : celle du prof si connu, sinon celle de la matière. */
export function couleurCours(nomMatiere: string, profs?: string): string {
  return profDeListe(profs)?.couleur ?? matiere(nomMatiere).couleur;
}

// --- Contenus ------------------------------------------------------------------
/** Entrées d'une rubrique. Les TP « document absent » n'y sont que si on les demande. */
export async function entrees(section: SectionKey, absents = false) {
  const liste = await getCollection(section as any, (e: any) => !e.data.brouillon && (absents || !e.data.absent));
  return (liste as any[]).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/**
 * Révision temporaire (champ `jusqua` d'un cours en brouillon) encore en ligne au moment de la compilation.
 * Elle n'apparaît dans aucune liste : seulement sa page, son entraînement et le bandeau de l'accueil.
 */
export function revisionActive(e: any, maintenant = Date.now()): boolean {
  return !!(e?.data?.brouillon && e.data.jusqua && maintenant < e.data.jusqua.valueOf());
}
export async function revisionsActives() {
  return ((await getCollection('cours', (e: any) => revisionActive(e))) as any[]).sort((a, b) => a.data.jusqua.valueOf() - b.data.jusqua.valueOf());
}

export function lienEntree(section: SectionKey, id: string) {
  return url(`${section}/${id}/`);
}

/**
 * JSON à placer dans un <script type="application/json"> : on échappe « < » pour
 * qu'un « </script> » contenu dans les données ne ferme pas la balise.
 */
export function jsonSur(valeur: unknown): string {
  return JSON.stringify(valeur).replace(/</g, '\\u003c');
}

/** Matière d'apprentissage d'un contenu, d'après la clé de son prof */
export function discipline(cleProf = ''): Discipline | undefined {
  return DISCIPLINES.find((d) => d.profs.includes(cleProf));
}
export function disciplineParCle(cle: string): Discipline | undefined {
  return DISCIPLINES.find((d) => d.cle === cle);
}

export { SECTIONS };
