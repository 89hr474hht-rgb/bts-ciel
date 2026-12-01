#!/usr/bin/env node
// Récupère l'emploi du temps et les devoirs depuis Pronote (via pawnote-lts,
// la version de pawnote utilisée par Papillon) et les écrit dans src/data/.
//
// LECTURE SEULE : on ne lit que l'EDT et les devoirs. Pas de notes, pas de
// messagerie, pas de vie scolaire. Les données écrites sont « de classe » :
// aucune info perso (devoir fait/pas fait, dispenses, noms d'élèves…).
//
// Session : variable d'env PRONOTE_SESSION (JSON) ou fichier .pronote/session.json
// créé par `npm run pronote:setup`.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as pronote from '@blockshub/pawnote-lts';

// pawnote interprète les horaires Pronote dans le fuseau de la machine : on force Paris
// (sinon un serveur en UTC, comme GitHub Actions, décale tout d'une heure).
process.env.TZ = 'Europe/Paris';

const RACINE = new URL('..', import.meta.url);
const FICHIER_SESSION = new URL('.pronote/session.json', RACINE);
const FICHIER_EDT = new URL('src/data/edt.json', RACINE);
const FICHIER_DEVOIRS = new URL('src/data/devoirs.json', RACINE);
const options = JSON.parse(await readFile(new URL('src/data/pronote-options.json', RACINE), 'utf8'));

async function lireSession() {
  if (process.env.PRONOTE_SESSION) return JSON.parse(process.env.PRONOTE_SESSION);
  if (existsSync(FICHIER_SESSION)) return JSON.parse(await readFile(FICHIER_SESSION, 'utf8'));
  throw new Error('Aucune session Pronote. Lance d\'abord : npm run pronote:setup');
}

async function sauverSession(s) {
  await mkdir(new URL('.pronote/', RACINE), { recursive: true });
  await writeFile(FICHIER_SESSION, JSON.stringify(s, null, 2) + '\n', { mode: 0o600 });

  // Pronote invalide l'ancien jeton à chaque connexion. En local, on recopie donc
  // aussitôt le nouveau dans le secret GitHub, sinon la synchro en ligne échoue.
  // (Sur GitHub Actions, c'est le workflow qui s'en charge.)
  if (!process.env.GITHUB_ACTIONS) {
    try {
      execFileSync('gh', ['secret', 'set', 'PRONOTE_SESSION'], {
        input: JSON.stringify(s),
        cwd: fileURLToPath(RACINE),
        stdio: ['pipe', 'ignore', 'pipe'],
      });
      console.log('✓ Nouveau jeton recopié dans le secret GitHub PRONOTE_SESSION');
    } catch {
      console.warn('! Secret GitHub non mis à jour : lance « gh secret set PRONOTE_SESSION < .pronote/session.json »');
      console.warn('  sinon la synchro en ligne échouera.');
    }
  }
}

/** Jour ISO à Paris → Date (midi UTC) */
const jourParis = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);
const dateIso = (iso) => new Date(iso + 'T00:00:00Z');
const plusJours = (date, n) => new Date(date.valueOf() + n * 864e5);

function texteDepuisHtml(html = '') {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Écrit le fichier seulement si le contenu a changé (évite des commits inutiles). */
async function ecrireSiChange(fichier, cle, liste) {
  const ancien = existsSync(fichier) ? JSON.parse(await readFile(fichier, 'utf8')) : {};
  if (JSON.stringify(ancien[cle]) === JSON.stringify(liste)) {
    console.log(`= ${cle} : inchangé`);
    return;
  }
  await writeFile(fichier, JSON.stringify({ majLe: new Date().toISOString(), [cle]: liste }, null, 2) + '\n');
  console.log(`✓ ${cle} : ${liste.length} élément(s) écrit(s)`);
}

// --- Connexion ---------------------------------------------------------------
const s = await lireSession();
const session = pronote.createSessionHandle();
let refresh;
try {
  refresh = await pronote.loginToken(session, {
    url: s.url,
    kind: s.kind ?? pronote.AccountKind.STUDENT,
    username: s.username,
    token: s.token,
    deviceUUID: s.deviceUUID,
    navigatorIdentifier: s.navigatorIdentifier,
  });
} catch (e) {
  console.error('✗ Connexion Pronote refusée :', e?.message ?? e);
  console.error('  Le jeton a probablement expiré → relance `npm run pronote:setup` puis mets à jour le secret PRONOTE_SESSION.');
  process.exit(1);
}
// Pronote renvoie un nouveau jeton : on le garde tout de suite pour la prochaine fois.
await sauverSession({ ...s, ...refresh, deviceUUID: s.deviceUUID });
console.log('✓ Connecté à Pronote');

// --- Emploi du temps ----------------------------------------------------------
const aujourdhui = dateIso(jourParis());
const lundiActuel = plusJours(aujourdhui, -((aujourdhui.getUTCDay() + 6) % 7));
const lundi = plusJours(lundiActuel, -7 * (options.semainesAvant ?? 0));
const finEdt = plusJours(lundiActuel, 7 * options.semaines - 1);

const tt = await pronote.timetableFromIntervals(session, lundi, finEdt);
pronote.parseTimetable(session, tt, {
  withCanceledClasses: true,
  withPlannedClasses: true,
  withSuperposedCanceledClasses: false,
});

const cours = tt.classes
  .map((c) => {
    const base = { debut: c.startDate.toISOString(), fin: c.endDate.toISOString() };
    if (c.is === 'lesson') {
      return {
        ...base,
        matiere: c.subject?.name ?? c.notes ?? 'Cours',
        salle: c.classrooms.join(', ') || undefined,
        groupe: c.groupNames.join(', ') || undefined,
        profs: options.afficherProfs ? c.teacherNames.join(', ') || undefined : undefined,
        annule: c.canceled || undefined,
        statut: c.status || undefined,
        controle: c.test || undefined,
        couleur: c.backgroundColor || undefined,
      };
    }
    if (c.is === 'activity') {
      return { ...base, matiere: c.title, couleur: c.backgroundColor || undefined };
    }
    return null; // retenues : perso, jamais publiées
  })
  .filter(Boolean)
  .sort((a, b) => a.debut.localeCompare(b.debut));

await ecrireSiChange(FICHIER_EDT, 'cours', cours);

// --- Devoirs --------------------------------------------------------------------
const debutDevoirs = plusJours(aujourdhui, -options.joursDevoirsAvant);
const finDevoirs = plusJours(aujourdhui, options.joursDevoirsApres);
let devoirs = [];
try {
  const liste = await pronote.assignmentsFromIntervals(session, debutDevoirs, finDevoirs);
  devoirs = liste
    .map((a) => ({
      id: a.id,
      matiere: a.subject?.name ?? 'Devoir',
      pour: a.deadline.toISOString(),
      description: texteDepuisHtml(a.description),
      couleur: a.backgroundColor || undefined,
    }))
    .filter((d) => d.description)
    .sort((a, b) => a.pour.localeCompare(b.pour) || a.matiere.localeCompare(b.matiere));
} catch (e) {
  console.warn('! Devoirs non récupérés :', e?.message ?? e);
  process.exitCode = 1;
}
if (!process.exitCode) await ecrireSiChange(FICHIER_DEVOIRS, 'devoirs', devoirs);
