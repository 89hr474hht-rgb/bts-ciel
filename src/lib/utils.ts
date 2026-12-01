import { getCollection } from 'astro:content';
import { SITE, SECTIONS, type SectionKey } from '../site.config';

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

export function fmt(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, ...opts }).format(d);
}

/** "2026-12-01" (jour à Paris) */
export function isoJour(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
}

/** Minutes depuis minuit, heure de Paris. */
export function minutesParis(d: Date): number {
  const [h, m] = fmt(d, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .split(':')
    .map(Number);
  return h * 60 + m;
}

export function heure(d: Date): string {
  return fmt(d, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(':', 'h');
}

/** Lundi de la semaine d'un jour ISO, en ISO. */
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

/** Couleur stable pour une matière (sauf si Pronote en fournit une). */
export function couleurMatiere(nom = '', couleur?: string): string {
  if (couleur) return couleur;
  let h = 0;
  for (const c of nom.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 62% 48%)`;
}

export async function entrees(section: SectionKey) {
  const liste = await getCollection(section as any, (e: any) => !e.data.brouillon);
  return (liste as any[]).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function lienEntree(section: SectionKey, id: string) {
  return url(`${section}/${id}/`);
}

export { SECTIONS };
