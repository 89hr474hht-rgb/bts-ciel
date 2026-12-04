/**
 * Inventaire des documents du site (page « Bibliothèque ») : calculé à la compilation.
 *
 * Sources : les `fichiers:` des cours, des TP et des contrôles, les ressources des profs (PROFS), et les fichiers
 * présents dans les dossiers de TP sans être listés (fichiers de départ, corrigés .cpp…).
 * Deux fichiers identiques (même empreinte SHA-256) forment une seule fiche rattachée à plusieurs pages.
 */
import { getCollection } from 'astro:content';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { PROFS } from '../site.config';
import { discipline, extension, tailleFichier, url } from './utils';

/** mixte = archive qui regroupe originaux et documents du site (zip d'un TP) */
export type Origine = 'prof' | 'refait' | 'copie' | 'mixte';
export type Nature = 'sujet' | 'depart' | 'cours' | 'fiche' | 'corrige' | 'complement' | 'script' | 'lot';

export const NATURES: Record<Nature, string> = {
  sujet: 'Sujet',
  depart: 'Fichier de départ',
  cours: 'Cours',
  fiche: 'Fiche de révision',
  corrige: 'Corrigé',
  complement: 'Complément',
  script: 'Script',
  lot: 'Lot complet (zip)',
};
export const ORIGINES: Record<Origine, { court: string; long: string }> = {
  prof: { court: 'Original du prof', long: 'Document distribué en classe, conservé sans modification.' },
  refait: { court: 'Version du site', long: 'Rédigé ou refait pour réviser (par le site ou un élève) : ce n\'est pas un document du prof.' },
  copie: { court: 'Copie modifiée', long: 'Copie d\'un original, modifiée (masquage, fichier complété, reconstitution) : voir la note.' },
  mixte: { court: 'Lot mixte', long: 'Archive qui regroupe les originaux du prof et les documents du site.' },
};

export type Rattachement = { titre: string; lien: string; type: 'cours' | 'tp' | 'controle' | 'ressource' };
/** Rubrique d'où vient un document (filtre « Rubrique » de la Bibliothèque) */
export const RUBRIQUES: Record<Rattachement['type'], string> = { cours: 'Cours', tp: 'TP', controle: 'Contrôle', ressource: 'Ressource du prof' };
export type Document = {
  cle: string; // empreinte courte
  chemin: string; // relatif à public/fichiers/
  nom: string;
  origine: Origine;
  nature: Nature;
  note?: string;
  format: string; // extension
  taille: string | null;
  octets: number;
  discipline: string; // clé de DISCIPLINES
  profs: string[]; // clés des profs
  rattachements: Rattachement[];
  autresChemins: string[]; // copies identiques ailleurs
  dossierTp: boolean; // fichier trouvé dans le dossier du TP sans être listé
};

const PUBLIC = join(process.cwd(), 'public', 'fichiers');
const empreinte = (chemin: string) => {
  try { return createHash('sha256').update(readFileSync(join(PUBLIC, chemin))).digest('hex'); } catch { return 'absent:' + chemin; }
};

/** Nature devinée quand elle n'est pas indiquée dans le frontmatter */
export function natureDe(f: { chemin: string; role?: string; origine?: string; nature?: string; nom?: string }, dansTp: boolean): Nature {
  if (f.nature) return f.nature as Nature;
  const c = f.chemin.toLowerCase();
  const nom = (f.nom ?? '').toLowerCase();
  if (c.endsWith('.zip')) return 'lot';
  if (/corrig/.test(c) || /corrig/.test(nom)) return 'corrige';
  if (c.endsWith('.sh')) return 'script';
  if (f.role === 'complet') return 'cours';
  if (f.role === 'resume' || /fiche|resume|révision|revision/.test(nom)) return 'fiche';
  if (/-exercices\.pdf$/.test(c)) return 'complement';
  if (/^sujet\b/.test(nom) && f.origine !== 'refait') return 'sujet';
  if (dansTp) return f.origine === 'refait' ? 'complement' : c.endsWith('.pdf') ? 'sujet' : 'depart';
  return f.origine === 'refait' ? 'complement' : 'cours';
}

let cache: Document[] | null = null;

export async function documents(): Promise<Document[]> {
  if (cache) return cache;
  const parCle = new Map<string, Document>();
  const ajouter = (f: any, ratt: Rattachement | null, cleProf: string | undefined, dansTp: boolean, dossierTp = false) => {
    if (!existsSync(join(PUBLIC, f.chemin))) return;
    const h = empreinte(f.chemin);
    const existant = parCle.get(h);
    const prof = cleProf ?? '';
    if (existant) {
      if (ratt && !existant.rattachements.some((r) => r.lien === ratt.lien)) existant.rattachements.push(ratt);
      if (prof && !existant.profs.includes(prof)) existant.profs.push(prof);
      if (existant.chemin !== f.chemin && !existant.autresChemins.includes(f.chemin)) {
        // Le fichier listé dans un frontmatter l'emporte sur le fichier trouvé dans un dossier
        if (existant.dossierTp && !dossierTp) { existant.autresChemins.push(existant.chemin); Object.assign(existant, { chemin: f.chemin, nom: f.nom, dossierTp: false }); }
        else existant.autresChemins.push(f.chemin);
      }
      return;
    }
    const octets = statSync(join(PUBLIC, f.chemin)).size;
    const nature = natureDe(f, dansTp);
    const nomCourt = basename(f.chemin);
    parCle.set(h, {
      cle: h.slice(0, 12),
      chemin: f.chemin,
      nom: f.nom,
      origine: nature === 'lot' ? 'mixte' : ((f.origine ?? 'prof') as Origine),
      nature,
      note: f.note,
      format: nomCourt.includes('.') ? extension(f.chemin) : 'exécutable',
      taille: tailleFichier(f.chemin),
      octets,
      discipline: discipline(prof)?.cle ?? 'autre',
      profs: prof ? [prof] : [],
      rattachements: ratt ? [ratt] : [],
      autresChemins: [],
      dossierTp,
    });
  };

  const cours = (await getCollection('cours', (e: any) => !e.data.brouillon)).sort((a: any, b: any) => a.data.chapitre - b.data.chapitre);
  for (const e of cours) {
    const r: Rattachement = { titre: `Chapitre ${e.data.chapitre} — ${e.data.titre}`, lien: url(`cours/${e.id}/`), type: 'cours' };
    for (const f of e.data.fichiers) ajouter(f, r, e.data.prof, false);
  }
  const tps = (await getCollection('tp', (e: any) => !e.data.brouillon && !e.data.absent)).sort((a: any, b: any) => (a.data.numero ?? 0) - (b.data.numero ?? 0));
  for (const e of tps) {
    const r: Rattachement = { titre: e.data.titre, lien: url(`tp/${e.id}/`), type: 'tp' };
    for (const f of e.data.fichiers) ajouter(f, r, e.data.prof, true);
  }
  // Fichiers des dossiers de TP non listés dans les frontmatters
  for (const e of tps) {
    const r: Rattachement = { titre: e.data.titre, lien: url(`tp/${e.id}/`), type: 'tp' };
    const dossier = e.data.fichiers.map((f: any) => f.chemin.match(/^(tp\/(?:[\w-]+\/)?TP\d+)\//)?.[1]).find(Boolean);
    if (!dossier || !existsSync(join(PUBLIC, dossier))) continue;
    const listes = new Set(e.data.fichiers.map((f: any) => f.chemin));
    const parcourir = (rel: string) => {
      for (const nom of readdirSync(join(PUBLIC, rel))) {
        // Images, icônes et polices des sites de départ : dans le zip et l'explorateur du TP, pas dans la liste
        if (nom.startsWith('.') || /\.(png|jpe?g|gif|ico|svg|webp|woff2?|ttf|otf)$/i.test(nom)) continue;
        const c = `${rel}/${nom}`;
        if (statSync(join(PUBLIC, c)).isDirectory()) parcourir(c);
        else if (!listes.has(c)) {
          const corrige = /(^|\/)corrig/i.test(c.slice(dossier.length));
          ajouter({ nom, chemin: c, origine: corrige ? 'refait' : 'prof', nature: corrige ? 'corrige' : undefined }, r, e.data.prof, true, true);
        }
      }
    };
    parcourir(dossier);
  }
  const controles = (await getCollection('controles', (e: any) => !e.data.brouillon)).sort((a: any, b: any) => a.data.numero - b.data.numero);
  for (const e of controles) {
    const r: Rattachement = { titre: e.data.titre, lien: url(`controles/${e.id}/`), type: 'controle' };
    for (const f of e.data.fichiers) ajouter(f, r, e.data.prof, false);
  }
  for (const p of PROFS) for (const res of p.ressources ?? []) {
    ajouter({ nom: res.nom, chemin: res.chemin, origine: 'refait' }, { titre: `Ressource : ${p.nom}`, lien: url(`cours/`), type: 'ressource' }, p.cle, false);
  }
  cache = [...parCle.values()];
  return cache;
}

/** Documents d'une page (cours ou TP), avec l'information « identique à un fichier d'une autre page » */
export async function documentsDe(lien: string) {
  return (await documents()).filter((d) => d.rattachements.some((r) => r.lien === lien));
}

export const nomFichier = (chemin: string) => basename(chemin);

export type Groupe = { cle: string; titre: string; sous: string; liste: any[] };
/**
 * Range les fichiers d'une page.
 * TP (ordre du cahier des charges) : sujet original, fichiers de départ, corrigé proposé, compléments.
 * Cours : documents du prof, puis versions du site (cours, fiches), puis exercices et corrigés.
 */
export function grouperFichiers(fichiers: any[], dansTp: boolean): Groupe[] {
  const avec = fichiers.map((f) => ({ ...f, origine: f.origine ?? 'prof', nature: natureDe(f, dansTp) }));
  const original = (f: any) => f.origine === 'prof' || f.origine === 'copie';
  const g: Groupe[] = dansTp
    ? [
        { cle: 'sujet', titre: 'Sujet original', sous: 'Tel que distribué en classe', liste: avec.filter((f) => original(f) && f.nature === 'sujet') },
        { cle: 'depart', titre: 'Fichiers de départ', sous: 'Fournis avec le sujet', liste: avec.filter((f) => original(f) && f.nature !== 'sujet' && f.nature !== 'corrige' && f.nature !== 'lot') },
        { cle: 'lot', titre: 'Tout le TP', sous: 'Sujet, fichiers et documents du site dans un zip', liste: avec.filter((f) => f.nature === 'lot') },
        { cle: 'corrige', titre: 'Corrigé proposé par le site', sous: "Ce n'est pas un corrigé officiel du prof", liste: avec.filter((f) => f.nature === 'corrige') },
        { cle: 'complement', titre: 'Compléments du site', sous: 'Versions refaites, fiches, scripts', liste: avec.filter((f) => f.origine === 'refait' && f.nature !== 'corrige' && f.nature !== 'lot') },
      ]
    : [
        { cle: 'prof', titre: 'Documents du prof', sous: 'Conservés sans modification', liste: avec.filter((f) => original(f) && f.nature !== 'corrige') },
        { cle: 'site', titre: 'Versions du site', sous: 'Rédigées pour réviser : ce ne sont pas des documents du prof', liste: avec.filter((f) => f.origine === 'refait' && !['corrige', 'complement'].includes(f.nature)) },
        { cle: 'exos', titre: 'Exercices et corrigés du site', sous: "Corrigés proposés, pas des corrigés officiels", liste: avec.filter((f) => f.nature === 'corrige' || (f.origine === 'refait' && f.nature === 'complement')) },
      ];
  return g.filter((x) => x.liste.length);
}

/* --- Bibliothèque rangée par prof : un cours, un TP ou un contrôle = une fiche avec tous ses fichiers --- */
export type Unite = {
  id: string;
  type: Rattachement['type'];
  etiquette: string; // « Ch. 3 », « TP 4 », « Contrôle 4 »
  titre: string;
  lien: string;
  fichiers: Document[];
  zip?: Document; // archive complète du TP
  texte: string; // mots pour la recherche
};
export type Rayon = { prof: (typeof PROFS)[number]; discipline: string; unites: Unite[] };

/** Dossier d'un fichier → type de page qui le « possède » (un sujet de TP cité par un cours reste rangé dans le TP) */
const proprietaire = (chemin: string): Rattachement['type'] | null =>
  chemin.startsWith('tp/') ? 'tp' : chemin.startsWith('controles/') ? 'controle' : chemin.startsWith('cours/') ? 'cours' : null;

export async function bibliotheque(): Promise<Rayon[]> {
  const docs = await documents();
  // Sujet et fichiers fournis d'abord, puis cours et fiches, exercices, et les corrigés en dernier
  const ordre: Nature[] = ['sujet', 'depart', 'cours', 'fiche', 'complement', 'script', 'corrige', 'lot'];
  const tri = (a: Document, b: Document) =>
    Number(a.origine !== 'prof' && a.origine !== 'copie') - Number(b.origine !== 'prof' && b.origine !== 'copie')
    || ordre.indexOf(a.nature) - ordre.indexOf(b.nature) || a.nom.localeCompare(b.nom, 'fr', { numeric: true });
  /** Fichiers rangés dans une page : ceux de son dossier, plus ceux qu'aucune page du bon type ne possède */
  const fichiersDe = (lien: string, type: Rattachement['type']) => docs.filter((d) => {
    if (!d.rattachements.some((r) => r.lien === lien)) return false;
    const p = proprietaire(d.chemin);
    return !p || p === type || !d.rattachements.some((r) => r.type === p);
  }).sort(tri);
  const unite = (type: Rattachement['type'], id: string, etiquette: string, titre: string, lien: string, prof: string): Unite => {
    const tous = fichiersDe(lien, type);
    const zip = tous.find((d) => d.nature === 'lot');
    const fichiers = tous.filter((d) => d !== zip);
    const nom = PROFS.find((p) => p.cle === prof);
    return { id, type, etiquette, titre, lien, fichiers, zip,
      texte: [etiquette, titre, RUBRIQUES[type], nom?.nom, nom?.matiere, ...fichiers.map((d) => `${d.nom} ${basename(d.chemin)}`)].join(' ').toLowerCase() };
  };
  const sansNumero = (t: string) => t.replace(/^(TP|Contrôle)\s*\d+\s*[—–:-]\s*/i, '');
  const cours = (await getCollection('cours', (e: any) => !e.data.brouillon)).sort((a: any, b: any) => a.data.chapitre - b.data.chapitre);
  const tps = (await getCollection('tp', (e: any) => !e.data.brouillon && !e.data.absent)).sort((a: any, b: any) => (a.data.numero ?? 0) - (b.data.numero ?? 0));
  const controles = (await getCollection('controles', (e: any) => !e.data.brouillon)).sort((a: any, b: any) => a.data.numero - b.data.numero);
  const rayons: Rayon[] = [];
  for (const p of PROFS) {
    const unites: Unite[] = [
      ...cours.filter((e: any) => e.data.prof === p.cle).map((e: any) => unite('cours', e.id, `Ch. ${e.data.chapitre}`, e.data.titre, url(`cours/${e.id}/`), p.cle)),
      ...tps.filter((e: any) => e.data.prof === p.cle).map((e: any) => unite('tp', e.id, `TP ${e.data.numero ?? ''}`.trim(), sansNumero(e.data.titre), url(`tp/${e.id}/`), p.cle)),
      ...controles.filter((e: any) => e.data.prof === p.cle).map((e: any) => unite('controle', e.id, `Contrôle ${e.data.numero}`, sansNumero(e.data.titre), url(`controles/${e.id}/`), p.cle)),
    ];
    const ressources = docs.filter((d) => d.profs.includes(p.cle) && d.rattachements.some((r) => r.type === 'ressource')).sort(tri);
    if (ressources.length) unites.push({ id: `${p.cle}-ressources`, type: 'ressource', etiquette: 'Fiches', titre: 'Ressources générales du prof', lien: '',
      fichiers: ressources, texte: ['ressources fiches', p.nom, p.matiere, ...ressources.map((d) => d.nom)].join(' ').toLowerCase() });
    const pleines = unites.filter((u) => u.fichiers.length || u.zip);
    if (pleines.length) rayons.push({ prof: p, discipline: discipline(p.cle)?.cle ?? 'autre', unites: pleines });
  }
  return rayons;
}
