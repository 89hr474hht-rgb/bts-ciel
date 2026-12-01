#!/usr/bin/env node
// Configuration UNIQUE de la connexion Pronote (à lancer sur ton Mac).
//
// Méthode recommandée (marche aussi si tu passes par un ENT, comme Papillon) :
//   1. Sur Pronote (navigateur), clique l'icône QR code « Se connecter avec l'appli mobile ».
//   2. Choisis un code à 4 chiffres, puis fais une capture d'écran du QR code (PNG).
//   3. Lance `npm run pronote:setup`, glisse la capture dans le terminal et tape le code.
//
// Le script crée .pronote/session.json (ignoré par git). Ce fichier contient un
// jeton qui remplace ton mot de passe : ne le partage jamais, ne le commit jamais.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { execFileSync } from 'node:child_process';
import { stdin, stdout } from 'node:process';
import * as pronote from '@blockshub/pawnote-lts';

const rl = createInterface({ input: stdin, output: stdout });
const RACINE = new URL('..', import.meta.url);

async function lireQr(entree) {
  entree = entree.trim().replace(/^['"]|['"]$/g, '').replace(/\\ /g, ' ');
  if (entree.startsWith('{')) return JSON.parse(entree);
  const { PNG } = await import('pngjs');
  const jsQR = (await import('jsqr')).default;
  const png = PNG.sync.read(await readFile(entree));
  const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  if (!code) throw new Error("QR code illisible : refais une capture plus nette (PNG) du QR seul.");
  return JSON.parse(code.data);
}

async function demanderSecret(question) {
  stdout.write(question);
  const rlm = createInterface({ input: stdin, output: stdout, terminal: true });
  rlm._writeToOutput = () => {};
  const r = await rlm.question('');
  rlm.close();
  stdout.write('\n');
  return r;
}

console.log('\n— Connexion Pronote pour le site BTS CIEL —\n');
console.log('1) QR code Pronote (recommandé, fonctionne avec un ENT)');
console.log('2) Identifiant + mot de passe Pronote (seulement sans ENT)\n');
const choix = (await rl.question('Méthode [1] : ')).trim() || '1';

const deviceUUID = randomUUID();
const session = pronote.createSessionHandle();
let refresh;

try {
  if (choix === '2') {
    const url = (await rl.question('URL Pronote (ex. https://0123456x.index-education.net/pronote/eleve.html) : ')).trim();
    const username = (await rl.question('Identifiant : ')).trim();
    rl.pause();
    const password = await demanderSecret('Mot de passe (invisible) : ');
    rl.resume();
    refresh = await pronote.loginCredentials(session, {
      url, username, password, kind: pronote.AccountKind.STUDENT, deviceUUID,
    });
  } else {
    const qr = await lireQr(await rl.question('Glisse ici la capture du QR code (ou colle son contenu JSON) : '));
    const pin = (await rl.question('Code à 4 chiffres choisi sur Pronote : ')).trim();
    refresh = await pronote.loginQrCode(session, { deviceUUID, pin, qr });
  }
} catch (e) {
  console.error('\n✗ Échec de la connexion :', e?.message ?? e);
  console.error('  (Le QR code expire vite : régénère-le et recommence.)');
  process.exit(1);
}

const sauvegarde = { ...refresh, deviceUUID };
await mkdir(new URL('.pronote/', RACINE), { recursive: true });
await writeFile(new URL('.pronote/session.json', RACINE), JSON.stringify(sauvegarde, null, 2) + '\n', { mode: 0o600 });
console.log(`\n✓ Connecté en tant que ${refresh.username}. Session enregistrée dans .pronote/session.json`);

const envoyer = (await rl.question('\nEnvoyer la session dans le secret GitHub PRONOTE_SESSION avec `gh` ? [O/n] : ')).trim().toLowerCase();
rl.close();
if (envoyer === '' || envoyer === 'o' || envoyer === 'oui' || envoyer === 'y') {
  try {
    execFileSync('gh', ['secret', 'set', 'PRONOTE_SESSION'], {
      input: JSON.stringify(sauvegarde),
      cwd: new URL('.', RACINE).pathname,
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    console.log('✓ Secret PRONOTE_SESSION mis à jour sur GitHub.');
  } catch {
    console.log('! Impossible avec gh. Fais-le à la main : gh secret set PRONOTE_SESSION < .pronote/session.json');
  }
}
console.log('\nTeste maintenant : npm run sync:pronote\n');
