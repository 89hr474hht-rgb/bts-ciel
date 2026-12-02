import { getCollection } from 'astro:content';
import edt from '../data/edt.json';
import pronote from '../data/devoirs.json';
import { isoJour, matiere, nomsProfs, profDuDevoir } from './utils';

export type TypeItem = 'controle' | 'oral' | 'devoir' | 'rappel' | 'info';
export type Item = {
  jour: string; type: TypeItem; matiere?: string; prof?: string;
  titre: string; details?: string; points: string[]; apreciser?: boolean;
  liens?: { nom: string; url: string }[]; fichiers?: { nom: string; chemin?: string; pronote?: boolean }[]; pronote?: string;
};

export const LIBELLES: Record<TypeItem, string> = { controle: 'Contrôle', oral: 'Oral', devoir: 'Devoir', rappel: 'Rappel', info: 'Info' };
const ORDRE: Record<TypeItem, number> = { controle: 0, oral: 1, devoir: 2, rappel: 3, info: 4 };

/** Entités HTML laissées par Pronote (« &#039; » → « ' »). */
const decoder = (s: string) =>
  s.replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .trim();

/** Pour comparer deux textes sans tenir compte des espaces, de la casse ni de la ponctuation. */
const empreinte = (s: string) => decoder(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}+]/gu, '');

/** Devoir Pronote pas (encore) réécrit : titre, texte et consignes, sans rien perdre. */
function decouper(brut: string, nomMatiere: string): Pick<Item, 'titre' | 'details' | 'points'> {
  const lignes = decoder(brut).split('\n').map((l) => l.trim()).filter(Boolean);
  const puce = /^(?:[-–•*]+\s*)(?=\S)/;
  const points = lignes.filter((l) => puce.test(l)).map((l) => l.replace(puce, ''));
  const textes = lignes.filter((l) => !puce.test(l));
  const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const court = textes[0] && textes[0].length <= 90;
  const suite = (court ? textes.slice(1) : textes).join('\n');
  return { titre: court ? maj(textes[0]) : `Travail à faire en ${matiere(nomMatiere).nom}`, details: suite || undefined, points };
}

/** Tout ce qu'il y a à faire : Pronote (réécrit si possible) + ajouts à la main, trié par date. */
export async function aFaire(): Promise<Item[]> {
  const manuel = await getCollection('manuel');
  const reecrits = await getCollection('reecrits');
  const items: Item[] = [];

  for (const m of manuel) {
    const { titre, details, points, type, matiere: mat, prof, apreciser, liens } = m.data;
    items.push({ jour: isoJour(m.data.date), type, matiere: mat, prof: nomsProfs(prof), titre, details, points, apreciser, liens });
  }
  for (const d of pronote.devoirs as any[]) {
    const jour = isoJour(new Date(d.pour));
    const r = reecrits.find((x) => x.data.jour === jour && empreinte(x.data.origine) === empreinte(d.description))?.data;
    const joint = !!(d.fichiers?.length || d.liens?.length);
    // Un doublon n'est masqué que si l'ajout manuel existe à la même date et qu'il n'y a rien de joint
    if (r?.couvertPar && !joint && manuel.some((m) => m.id === r.couvertPar && isoJour(m.data.date) === jour)) continue;
    const texte = r ? { titre: r.titre, details: r.details, points: r.points } : decouper(d.description, d.matiere);
    items.push({ jour, type: r?.type ?? 'devoir', matiere: d.matiere, prof: profDuDevoir(d), ...texte, liens: d.liens, fichiers: d.fichiers, pronote: d.pronote });
  }
  for (const c of edt.cours as any[]) {
    if (!c.controle || c.annule) continue;
    const jour = isoJour(new Date(c.debut));
    const deja = items.some((i) => i.jour === jour && (i.type === 'controle' || i.type === 'oral') && matiere(i.matiere).cle === matiere(c.matiere).cle);
    if (!deja) items.push({ jour, type: 'controle', matiere: c.matiere, prof: nomsProfs(c.profs), titre: 'Contrôle annoncé sur Pronote', points: [], apreciser: true });
  }
  return items.sort((a, b) => a.jour.localeCompare(b.jour) || ORDRE[a.type] - ORDRE[b.type]);
}
