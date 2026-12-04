# BTS CIEL — site de la classe

Cours par matière (Apprendre), TP, bibliothèque de documents (originaux des profs séparés des
versions du site), quiz avec révisions espacées, et la vie de classe avec **l'emploi du temps et les
devoirs Pronote** + les ajouts manuels.

- Historique des versions : [CHANGELOG.md](CHANGELOG.md) (aussi affiché dans l'Aide du site).
- Sécurité, secrets, accès : [docs/SECURITE.md](docs/SECURITE.md).
- Refonte de décembre 2026 : [docs/refonte/](docs/refonte/) (rapport de tests, décisions à prendre, limites).

- Public mais **non référencé** : `noindex` sur toutes les pages + `robots.txt` qui bloque tout.
- Aucune donnée perso : voir les règles dans [CLAUDE.md](CLAUDE.md).

## Lancer en local

```bash
npm install
npm run dev        # http://localhost:4321
npm test           # correcteur des quiz, réponses attendues, ancres (lancé aussi avant chaque déploiement)
npm run build      # vérifie que tout compile
```

## Structure

```
src/content/cours/            → chapitres (.mdx) : résumé, cours complet, statut
src/content/exercices/        → exercices corrigés d'un chapitre (même nom que le cours)
src/content/quiz/             → quiz et tests blancs (YAML, `langage:` pour le correcteur)
src/content/tp/               → TP (.md/.mdx) — fichiers dans public/fichiers/tp/
src/content/controles/        → contrôles rendus : sujet retranscrit + correction (PDF dans public/fichiers/controles/)
src/lib/correcteur.ts         → correction des réponses tapées selon le langage (tests : tests/)
src/lib/documents.ts          → inventaire des documents (page Bibliothèque, /bibliotheque/inventaire.csv)
src/site.config.ts            → profs (PROFS) et matières (DISCIPLINES)
src/content/comptes-rendus/   → comptes rendus
src/content/notes-profs/      → ce que les profs disent hors Pronote
src/data/manuel.yaml          → ajouts manuels (devoirs, contrôles, infos)
src/data/edt.json             → généré par la synchro Pronote
src/data/devoirs.json         → généré par la synchro Pronote
src/data/pronote-options.json → options de synchro (afficher les profs, nb de semaines…)
scripts/                      → connexion/synchro Pronote (pawnote-lts, la lib de Papillon) + zips des TP
```

## Mise en ligne (GitHub Pages)

1. Créer le dépôt sur GitHub et pousser `main`.
2. *Settings → Pages → Source : **GitHub Actions***.
3. Chaque push sur `main` redéploie le site (`.github/workflows/deploy.yml`).

## Synchro Pronote

La synchro utilise **@blockshub/pawnote-lts**, la version maintenue de pawnote utilisée par Papillon
(compatible Pronote 2026).
Elle lit seulement l'emploi du temps et les devoirs.

### 1. Connexion (une seule fois, sur ton Mac)

```bash
npm run pronote:setup
```

- **QR code (recommandé, marche avec un ENT)** : sur Pronote dans le navigateur, ouvre le
  QR code « appli mobile », choisis un code à 4 chiffres, fais une capture d'écran du QR,
  glisse-la dans le terminal puis tape le code.
- **Identifiant / mot de passe** : seulement si tu te connectes directement à Pronote, sans ENT.

Le script crée `.pronote/session.json` (jamais commité) et propose de l'envoyer
dans le secret GitHub `PRONOTE_SESSION`. Teste ensuite :

```bash
npm run sync:pronote
```

### 2. Secrets GitHub (Settings → Secrets and variables → Actions)

| Secret | Contenu |
|---|---|
| `PRONOTE_SESSION` | contenu de `.pronote/session.json` (fait par `pronote:setup`) |
| `SECRETS_PAT` | token GitHub *fine-grained*, limité à ce dépôt, permission **Secrets : Read and write** |

`SECRETS_PAT` sert à réenregistrer le nouveau jeton que Pronote renvoie à chaque connexion.

### 3. Automatique

`.github/workflows/sync-pronote.yml` tourne matin, midi et fin d'après-midi (deux passages par créneau) du lundi au samedi
(et à la demande via *Actions → Synchro Pronote → Run workflow*). S'il y a du nouveau,
il commit `edt.json` et `devoirs.json` puis redéploie le site.

Si la synchro échoue avec « connexion refusée », le jeton a expiré : relance `npm run pronote:setup`.
