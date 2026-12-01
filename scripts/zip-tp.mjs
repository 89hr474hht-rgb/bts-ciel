#!/usr/bin/env node
// Crée un zip par TP (lancé automatiquement avant `dev` et `build`) :
//   public/fichiers/tp/TPn.zip  → sujet + fichiers du TP n
// Les .zip sont générés, pas commités (voir .gitignore).

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = fileURLToPath(new URL('../public/fichiers/tp/', import.meta.url));

const zip = (cwd, sortie, ...entrees) => {
  rmSync(sortie, { force: true });
  execFileSync('zip', ['-rq9X', sortie, ...entrees, '-x', '*.DS_Store'], { cwd });
};

const presents = existsSync(DOSSIER)
  ? readdirSync(DOSSIER, { withFileTypes: true }).filter((d) => d.isDirectory() && /^TP\d+$/.test(d.name)).map((d) => d.name)
  : [];
for (const tp of presents) zip(DOSSIER, join(DOSSIER, `${tp}.zip`), tp);

rmSync(join(DOSSIER, 'TP1-a-TP6.zip'), { force: true }); // ancienne archive globale
console.log(`✓ Archives TP : ${presents.join(', ')}`);
