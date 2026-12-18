#!/usr/bin/env node
// Crée un zip par TP (lancé automatiquement avant `dev` et `build`) :
//   public/fichiers/tp/TPn.zip          → sujet + fichiers du TP n (De Cecco)
//   public/fichiers/tp/<prof>/TPn.zip   → idem pour les autres profs
//   …/TPn/TPn-rendu.zip                  → le dossier TPn/rendu seul (fichiers à envoyer au prof), s'il existe
// Les .zip sont générés, pas commités (voir .gitignore).

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = fileURLToPath(new URL('../public/fichiers/tp/', import.meta.url));

const zip = (cwd, sortie, ...entrees) => {
  rmSync(sortie, { force: true });
  execFileSync('zip', ['-rq9X', sortie, ...entrees, '-x', '*.DS_Store', '*-rendu.zip'], { cwd });
};
const dossiers = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name) : []);

const faits = [];
for (const base of ['', ...dossiers(DOSSIER).filter((n) => !/^TP\d+$/.test(n))]) {
  const dir = join(DOSSIER, base);
  for (const tp of dossiers(dir).filter((n) => /^TP\d+$/.test(n))) {
    zip(dir, join(dir, `${tp}.zip`), tp);
    if (existsSync(join(dir, tp, 'rendu'))) zip(join(dir, tp), join(dir, tp, `${tp}-rendu.zip`), 'rendu');
    faits.push(join(base, tp));
  }
}
console.log(`✓ Archives TP : ${faits.join(', ')}`);
