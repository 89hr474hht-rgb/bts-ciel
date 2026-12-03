#!/usr/bin/env node
// Range tous les documents du site (originaux et refaits) dans un dossier clair :
//   <dossier>/<Prof — matière>/Cours/Chapitre NN — titre/…
//                              /TP/TPn — titre/…   (+ tous les fichiers du TP)
//                              /Ressources/…
// Usage : node scripts/exporter-ssd.mjs "/Volumes/SSD-H/BTS CIEL - Cours et TP"
// Le dossier est reconstruit à chaque lancement (rien d'autre n'est touché).
import { readFileSync, readdirSync, existsSync, mkdirSync, copyFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { parse } from 'yaml';

const RACINE = new URL('..', import.meta.url).pathname;
const SORTIE = process.argv[2];
if (!SORTIE) { console.error('Indique le dossier de sortie.'); process.exit(1); }
const PUB = join(RACINE, 'public/fichiers');

// Profs (nom, matière) lus dans site.config.ts
const conf = readFileSync(join(RACINE, 'src/site.config.ts'), 'utf8');
const profs = {};
const bloc = conf.slice(conf.indexOf('export const PROFS'), conf.indexOf('];', conf.indexOf('export const PROFS')));
for (const entree of bloc.split(/\n\s*\{ cle: /).slice(1)) {
  const m = entree.match(/^'([^']+)', nom: '([^']+)', pronote: '[^']*', matiere: '([^']+)'/);
  if (!m) continue;
  const ress = [...entree.matchAll(/nom: '([^']+)', chemin: '([^']+)'/g)].map((r) => ({ nom: r[1], chemin: r[2] }));
  profs[m[1]] = { nom: m[2], matiere: m[3], ress };
}
const propre = (s) => s.replace(/[\/\\:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
const dossierProf = (cle) => {
  const p = profs[cle];
  return p ? propre(`${p.nom.replace(/^\w\. /, '')} — ${p.matiere}`) : propre(cle ?? 'Sans prof');
};
const lire = (f) => {
  const t = readFileSync(f, 'utf8');
  const m = t.match(/^---\n([\s\S]*?)\n---/);
  return m ? parse(m[1]) : {};
};
let n = 0;
const copier = (src, dest) => {
  if (!existsSync(src)) return;
  mkdirSync(join(dest, '..'), { recursive: true });
  copyFileSync(src, dest); n++;
};
const nomFichier = (f) => {
  const ext = extname(f.chemin);
  return propre(f.nom.replace(/\s*\((PDF|zip|ZIP)\)\s*$/, '')) + (f.nom.toLowerCase().endsWith(ext) ? '' : ext);
};
const ranger = (f, dossier) => {
  const sous = f.origine === 'refait' ? 'Versions refaites' : 'Originaux du prof';
  copier(join(PUB, f.chemin), join(dossier, sous, nomFichier(f)));
};

rmSync(SORTIE, { recursive: true, force: true });
mkdirSync(SORTIE, { recursive: true });
const sommaire = {};

// Cours (avec PDF des exercices et corrigés quand il y en a)
const dirCours = join(RACINE, 'src/content/cours');
for (const f of readdirSync(dirCours).filter((x) => /^[^_].*\.mdx?$/.test(x))) {
  const d = lire(join(dirCours, f));
  if (d.brouillon) continue;
  const dossier = join(SORTIE, dossierProf(d.prof), 'Cours', propre(`Chapitre ${String(d.chapitre).padStart(2, '0')} — ${d.titre}`));
  mkdirSync(dossier, { recursive: true });
  for (const fi of d.fichiers ?? []) {
    if (/\.zip$/i.test(fi.chemin)) continue;
    const exo = /-(exercices|corriges)\.pdf$/.test(fi.chemin);
    if (exo) copier(join(PUB, fi.chemin), join(dossier, 'Exercices', nomFichier(fi)));
    else ranger(fi, dossier);
  }
  (sommaire[dossierProf(d.prof)] ??= []).push(`Cours · Chapitre ${d.chapitre} — ${d.titre}`);
}

// TP : fichiers listés + tout le dossier du TP (fichiers de travail, corrigés…)
const dirTp = join(RACINE, 'src/content/tp');
for (const f of readdirSync(dirTp).filter((x) => /^[^_].*\.mdx?$/.test(x))) {
  const d = lire(join(dirTp, f));
  if (d.brouillon || d.absent) continue;
  const titre = String(d.titre).replace(/^TP\s*\d+\s*[—–-]\s*/, '');
  const dossier = join(SORTIE, dossierProf(d.prof), 'TP', propre(`TP${d.numero ?? ''} — ${titre}`));
  mkdirSync(dossier, { recursive: true });
  const dejaVus = new Set();
  for (const fi of d.fichiers ?? []) {
    if (/\.zip$/i.test(fi.chemin)) continue;
    ranger(fi, dossier);
    dejaVus.add(join(PUB, fi.chemin));
  }
  // Dossier du TP (ex. tp/leroy/TP4/, tp/TP6/) : fichiers de travail
  const rep = (d.fichiers ?? []).map((fi) => fi.chemin.match(/^(tp\/(?:[\w-]+\/)?TP\d+)\//)?.[1]).find(Boolean);
  if (rep) {
    const parcourir = (abs, rel) => {
      for (const e of readdirSync(abs)) {
        if (e.startsWith('.')) continue;
        const a = join(abs, e), r = join(rel, e);
        if (statSync(a).isDirectory()) parcourir(a, r);
        else if (!dejaVus.has(a)) copier(a, join(dossier, 'Fichiers du TP', r));
      }
    };
    parcourir(join(PUB, rep), '');
  }
  (sommaire[dossierProf(d.prof)] ??= []).push(`TP${d.numero} — ${titre}`);
}

// Ressources des profs (fiches globales)
for (const [cle, p] of Object.entries(profs)) {
  for (const r of p.ress) copier(join(PUB, r.chemin), join(SORTIE, dossierProf(cle), 'Ressources', propre(r.nom) + extname(r.chemin)));
}

// Sommaire
const lignes = ['BTS CIEL — cours et TP rangés par prof', `Mis à jour le ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}`, ''];
for (const [p, l] of Object.entries(sommaire).sort()) lignes.push(p, ...l.sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((x) => `  · ${x}`), '');
writeFileSync(join(SORTIE, 'Sommaire.txt'), lignes.join('\n'));
console.log(`✓ ${n} fichiers rangés dans ${SORTIE}`);
