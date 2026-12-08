import { getCollection } from 'astro:content';
import edt from '../data/edt.json';
import pronote from '../data/devoirs.json';
import { entrees, isoJour, lienEntree, matiere, nomsProfs, profDuDevoir, url } from './utils';
import { PROFS } from '../site.config';

export type TypeItem = 'controle' | 'oral' | 'devoir' | 'rappel' | 'info';
export type Item = {
  jour: string; type: TypeItem; matiere?: string; prof?: string;
  titre: string; details?: string; points: string[]; apreciser?: boolean;
  liens?: { nom: string; url: string }[]; fichiers?: { nom: string; chemin?: string; pronote?: boolean }[]; pronote?: string;
  /** Pages du site liées à ce devoir (cours, TP, entraînement) */
  voir: Lien[];
};
export type Lien = { nom: string; href: string; type: 'cours' | 'tp' | 'quiz' };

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

/** Seuls les vrais liens web sont affichés (données venant de Pronote ou tapées à la main). */
const liensWeb = (l?: { nom: string; url: string }[]) => l?.filter((x) => /^https?:\/\//i.test(x.url));

// --- Liens vers le site ---------------------------------------------------------
const plat = (s: string) => ` ${decoder(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ')} `;
const VIDES = new Set(['dune', 'pour', 'avec', 'dans', 'premiers', 'premieres', 'variable', 'reelle', 'faire', 'cours', 'bases', 'introduction', 'programmes', 'programme']);

/** Numéros de TP cités : « TP2 et TP3 », « TP 2, 3 », « les TP2 et 3 ». */
function numerosTp(texte: string): number[] {
  return [...texte.matchAll(/\bTPs?\s*n?°?\s*(\d{1,2})((?:\s*(?:,|et|&)\s*(?:TP\s*)?\d{1,2}\b)*)/gi)].flatMap((m) => [Number(m[1]), ...(m[2].match(/\d+/g) ?? []).map(Number)]);
}

/** Cours et TP du même prof et de la même matière dont parle le devoir. */
async function liensDuSite(i: Item, cles: string[]): Promise<Lien[]> {
  const texte = [i.titre, i.details, ...i.points, ...(i.fichiers ?? []).map((f) => f.nom)].join(' ');
  const p = plat(texte);
  const meme = (e: any) => cles.includes(e.data.prof) && matiere(e.data.matiere).cle === matiere(i.matiere).cle;
  const liens: Lien[] = [];
  const nums = new Set(numerosTp(texte));
  const quiz = new Set((await getCollection('quiz')).map((q: any) => q.data.cours));
  const cours = (await entrees('cours')).filter(meme).sort((a, b) => a.data.chapitre - b.data.chapitre);
  for (const t of (await entrees('tp')).filter(meme)) {
    if (nums.has(t.data.numero)) liens.push({ nom: `TP${t.data.numero}`, href: lienEntree('tp', t.id), type: 'tp' });
  }
  for (const c of cours) {
    // Mots du titre et étiquettes du chapitre retrouvés dans le devoir, ou TP lié
    const mots = plat(c.data.titre).trim().split(' ').filter((m) => m.length > 4 && !VIDES.has(m));
    const titre = mots.length > 0 && mots.every((m) => p.includes(` ${m} `));
    const etiquette = c.data.tags.some((t: string) => plat(t).trim().length > 3 && p.includes(plat(t)));
    if (titre || etiquette || c.data.tp.some((n: number) => nums.has(n))) ajouterCours(liens, c, quiz, i.type);
  }
  return liens.sort((a, b) => ['tp', 'cours', 'quiz'].indexOf(a.type) - ['tp', 'cours', 'quiz'].indexOf(b.type)).slice(0, 6);
}
function ajouterCours(liens: Lien[], c: any, quiz: Set<string>, type: TypeItem) {
  liens.push({ nom: c.data.titre, href: lienEntree('cours', c.id), type: 'cours' });
  if (quiz.has(c.id) && (type === 'controle' || type === 'oral')) liens.push({ nom: "S'entraîner", href: url(`cours/${c.id}/entrainement/`), type: 'quiz' });
}

/** Tout ce qu'il y a à faire : Pronote (réécrit si possible) + ajouts à la main, trié par date. */
export async function aFaire(): Promise<Item[]> {
  const manuel = await getCollection('manuel');
  const reecrits = await getCollection('reecrits');
  const items: Item[] = [];
  const cles = new Map<Item, string[]>();
  const clesDe = (noms = '') => PROFS.filter((p) => noms.includes(p.pronote) || p.cle === noms).map((p) => p.cle);

  for (const m of manuel) {
    const { titre, details, points, type, matiere: mat, prof, apreciser, liens, voir } = m.data;
    const item: Item = { jour: isoJour(m.data.date), type, matiere: mat, prof: nomsProfs(prof), titre, details, points, apreciser, liens: liensWeb(liens), voir: (voir ?? []).map((v: any) => ({ nom: v.nom, href: url(v.lien), type: v.type })) };
    items.push(item);
    if (!voir) cles.set(item, clesDe(prof));
  }
  for (const d of pronote.devoirs as any[]) {
    const jour = isoJour(new Date(d.pour));
    const r = reecrits.find((x) => x.data.jour === jour && empreinte(x.data.origine) === empreinte(d.description))?.data;
    const joint = !!(d.fichiers?.length || d.liens?.length);
    // Un doublon n'est masqué que si l'ajout manuel existe à la même date et qu'il n'y a rien de joint
    if (r?.couvertPar && !joint && manuel.some((m) => m.id === r.couvertPar && isoJour(m.data.date) === jour)) continue;
    const texte = r ? { titre: r.titre, details: r.details, points: r.points, apreciser: r.apreciser } : decouper(d.description, d.matiere);
    const item: Item = { jour, type: r?.type ?? 'devoir', matiere: d.matiere, prof: profDuDevoir(d), ...texte, liens: liensWeb(d.liens), fichiers: d.fichiers, pronote: /^https:\/\//.test(d.pronote ?? '') ? d.pronote : undefined, voir: [] };
    items.push(item);
    cles.set(item, clesDe(d.profs));
  }
  for (const c of edt.cours as any[]) {
    if (!c.controle || c.annule) continue;
    const jour = isoJour(new Date(c.debut));
    const deja = items.some((i) => i.jour === jour && (i.type === 'controle' || i.type === 'oral') && matiere(i.matiere).cle === matiere(c.matiere).cle);
    if (!deja) items.push({ jour, type: 'controle', matiere: c.matiere, prof: nomsProfs(c.profs), titre: 'Contrôle annoncé sur Pronote', points: [], apreciser: true, voir: [] });
  }
  for (const [item, c] of cles) item.voir = await liensDuSite(item, c);
  return items.sort((a, b) => a.jour.localeCompare(b.jour) || ORDRE[a.type] - ORDRE[b.type]);
}
