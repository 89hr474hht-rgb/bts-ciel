#!/usr/bin/env node
// Crée les archives à télécharger (lancé automatiquement avant `dev` et `build`) :
//   public/fichiers/tp/TP1-a-TP6.zip  → tous les TP de 1 à 6 (bouton du menu)
//   public/fichiers/tp/TPn.zip        → un TP seul
// Les .zip sont générés, pas commités (voir .gitignore).

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER = fileURLToPath(new URL('../public/fichiers/tp/', import.meta.url));
const TPS = ['TP1', 'TP2', 'TP3', 'TP4', 'TP5', 'TP6'];
const NOM_GLOBAL = 'TP1-a-TP6.zip';
const RACINE_ZIP = 'TP BTS CIEL';

const zip = (cwd, sortie, ...entrees) => {
  rmSync(sortie, { force: true });
  execFileSync('zip', ['-rq9X', sortie, ...entrees, '-x', '*.DS_Store'], { cwd });
};

const presents = TPS.filter((tp) => existsSync(join(DOSSIER, tp)));
for (const tp of presents) zip(DOSSIER, join(DOSSIER, `${tp}.zip`), tp);

// Archive globale avec un dossier racine propre
const tmp = mkdtempSync(join(tmpdir(), 'zip-tp-'));
try {
  for (const tp of presents) cpSync(join(DOSSIER, tp), join(tmp, RACINE_ZIP, tp), { recursive: true });
  zip(tmp, join(DOSSIER, NOM_GLOBAL), RACINE_ZIP);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.log(`✓ Archives TP : ${presents.join(', ')} + ${NOM_GLOBAL}`);
