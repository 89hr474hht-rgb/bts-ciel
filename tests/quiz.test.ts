// Contrôle de tous les quiz : `npm test`
// - chaque réponse de référence (et la solution affichée) est acceptée par le correcteur ;
// - les index des QCM et les explications par choix sont cohérents ;
// - chaque thème renvoie vers un titre qui existe dans le cours ;
// - cas réels de non-régression (audit du 3 décembre 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import GithubSlugger from 'github-slugger';
import { corriger } from '../src/lib/correcteur.ts';

const DIR = new URL('../src/content/quiz/', import.meta.url);
const COURS = new URL('../src/content/cours/', import.meta.url);
const fichiers = readdirSync(DIR).filter((f) => /^[^_].*\.ya?ml$/.test(f));
const quiz = fichiers.map((f) => ({ f, d: parse(readFileSync(new URL(f, DIR), 'utf8')) }));
const toutes = (d: any) => [...(d.quiz ?? []), ...(d.test ?? [])];
const parId = new Map<string, any>();
for (const { f, d } of quiz) for (const qq of toutes(d)) parId.set(`${f.replace(/\.ya?ml$/, '')}/${qq.id}`, { ...qq, langage: qq.langage ?? d.langage ?? 'texte', maths: d.maths });

test('Chaque réponse de référence est acceptée', () => {
  const erreurs: string[] = [];
  for (const [cle, qq] of parId) {
    if (qq.type !== 'saisie' || qq.maths) continue;
    for (const r of [...qq.reponses, qq.solution]) {
      const v = corriger(qq, r);
      if (!v.juste) erreurs.push(`${cle} : « ${r} » refusée${v.malFormee ? ` (${v.malFormee})` : ''}`);
    }
    for (const m of qq.motifs ?? []) {
      try { new RegExp(m); } catch { erreurs.push(`${cle} : motif invalide ${m}`); }
    }
  }
  assert.deepEqual(erreurs, []);
});

test('QCM : index, explications par choix, ids uniques', () => {
  const erreurs: string[] = [];
  for (const { f, d } of quiz) {
    const ids = new Set<string>();
    for (const qq of toutes(d)) {
      if (ids.has(qq.id)) erreurs.push(`${f} : id en double ${qq.id}`);
      ids.add(qq.id);
      if (!d.themes?.[qq.theme]) erreurs.push(`${f}/${qq.id} : thème inconnu ${qq.theme}`);
      if (!qq.explication?.trim()) erreurs.push(`${f}/${qq.id} : pas d'explication`);
      if (qq.type !== 'qcm') continue;
      const rep = Array.isArray(qq.reponse) ? qq.reponse : [qq.reponse];
      for (const r of rep) if (!(Number.isInteger(r) && r >= 0 && r < qq.choix.length)) erreurs.push(`${f}/${qq.id} : index ${r} hors des choix`);
      if (new Set(qq.choix).size !== qq.choix.length) erreurs.push(`${f}/${qq.id} : deux choix identiques`);
      if (qq.explications && qq.explications.length !== qq.choix.length) erreurs.push(`${f}/${qq.id} : ${qq.explications.length} explications pour ${qq.choix.length} choix`);
    }
  }
  assert.deepEqual(erreurs, []);
});

test('Chaque thème renvoie vers un titre du cours', () => {
  const erreurs: string[] = [];
  for (const { f, d } of quiz) {
    const chemin = ['mdx', 'md'].map((x) => new URL(`${d.cours}.${x}`, COURS)).find((u) => existsSync(u));
    if (!chemin) { erreurs.push(`${f} : cours ${d.cours} introuvable`); continue; }
    const texte = readFileSync(chemin, 'utf8').replace(/```[\s\S]*?```/g, '');
    const slugger = new GithubSlugger();
    const ancres = new Set([...texte.matchAll(/^#{2,4}\s+(.+?)\s*$/gm)].map((m) => slugger.slug(m[1].replace(/`/g, ''))));
    for (const [k, t] of Object.entries<any>(d.themes ?? {})) if (t.ancre && !ancres.has(t.ancre)) erreurs.push(`${f} : thème ${k} → ancre « ${t.ancre} » absente`);
  }
  assert.deepEqual(erreurs, []);
});

// Réponses réelles relevées par l'audit : [question, réponse, attendu]
const CAS: [string, string, boolean][] = [
  ['leroy-07-entrees-sorties/t-muette', './sorties >/dev/null 2>&1', true],
  ['leroy-07-entrees-sorties/t-muette', './sorties > /dev/null 2 >&1', false],
  ['leroy-07-entrees-sorties/t-muette', './sorties 2>&1 > /dev/null', false],
  ['leroy-07-entrees-sorties/t-erreurs-log', './sauvegarde 2>>erreurs.log', true],
  ['leroy-07-entrees-sorties/t-erreurs-log', './sauvegarde 2 >> erreurs.log', false],
  ['leroy-07-entrees-sorties/t-codes-postaux', "cut -d ';' -f3 annuaire.txt", true],
  ['leroy-07-entrees-sorties/t-codes-postaux', 'cut -d ";" -f 3 annuaire.txt', true],
  ['leroy-07-entrees-sorties/t-codes-postaux', 'cut -d; -f3 annuaire.txt', false],
  ['leroy-04-commandes/t-saisie-path', "echo '$PATH'", false],
  ['leroy-04-commandes/t-saisie-path', 'echo "${PATH}"', true],
  ['leroy-05-caracteres-speciaux/t-cp-espace', "cp \"un fichier.txt' fic", false],
  ['leroy-05-caracteres-speciaux/t-cp-espace', "cp 'un fichier.txt' fic", true],
  ['leroy-03-droits/t-umask-saisie', 'umask 77', true],
  ['de-cecco-06-php-formulaires/t-header', "header('Location: meteo.php'); exit;", true],
  ['de-cecco-06-php-formulaires/t-header', 'header("Location: meteo.php");', true],
  ['de-cecco-03-javascript/t-innerhtml', 'document.getElementById("p1").textContent = "Bonjour";', true],
  ['de-cecco-03-javascript/t-setinterval', 'setInterval(() => changer(), 3000)', true],
  ['de-cecco-03-javascript/t-setinterval', 'setInterval(changer(), 3000)', false],
  ['salamat-info-01-premiers-programmes/t-const', '#define MAXIMUM 50', true],
  ['neou-01-premiers-programmes/t-cmd-compiler', 'g++ -Wall -Wextra mesure.cpp -o mesure', true],
  ['neou-01-premiers-programmes/t-cmd-compiler', 'g++ mesure.cpp -o mesure.cpp', false],
  ['salamat-info-01-premiers-programmes/t-gpp', 'g++ -Wall -Wextra reseau.cpp -o reseau', true],
];

test('Cas réels de l\'audit', () => {
  const erreurs: string[] = [];
  for (const [cle, rep, attendu] of CAS) {
    const qq = parId.get(cle);
    if (!qq) { erreurs.push(`${cle} : question introuvable`); continue; }
    if (corriger(qq, rep).juste !== attendu) erreurs.push(`${cle} : « ${rep} » devrait être ${attendu ? 'accepté' : 'refusé'}`);
  }
  assert.deepEqual(erreurs, []);
});
