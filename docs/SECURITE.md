# Sécurité, secrets et accès

État au 3 décembre 2026, après la refonte. Ce document décrit ce qui est public, où sont les secrets, ce qui a été durci et ce qui reste à décider.

## 1. Ce qui est public

- **Le dépôt GitHub et le site GitHub Pages sont publics.** Le site est non référencé (`noindex`, `robots.txt`), mais toute personne qui a l'adresse peut tout lire, y compris l'emploi du temps et les devoirs.
- **Aucune page n'est protégée par mot de passe**, et le site ne prétend nulle part qu'une page est privée. La page « Vie de classe » l'écrit explicitement.
- Données publiées : noms des profs (choix de la classe), salles, horaires, cours annulés ou modifiés, devoirs et contrôles. **Pas** de notes, d'absences d'élèves, de noms d'élèves ni de contacts.

## 2. Contrôle d'accès réel : options (décision à prendre)

Une page statique ne devient pas privée parce qu'elle est cachée ou protégée en JavaScript. Pour réserver la vie de classe aux élèves, il faut un contrôle côté hébergement. Rien n'a été changé dans l'hébergement.

| Option | Ce qui est protégé | Avantages | Contraintes |
|---|---|---|---|
| A. Garder tout public (état actuel) | Rien | Aucun changement, aucun compte | L'emploi du temps et les devoirs restent lisibles par qui a l'adresse |
| B. Vie de classe sur un second site protégé (ex. Cloudflare Pages + Cloudflare Access, gratuit jusqu'à 50 personnes) | Emploi du temps, devoirs | Le site pédagogique reste public et simple ; vraie authentification (code envoyé par e-mail) | Il faut la liste des adresses e-mail autorisées (donnée personnelle, à gérer hors du dépôt) ; second déploiement à maintenir ; le dépôt GitHub doit alors cesser de publier `edt.json` / `devoirs.json` (dépôt privé ou données hors dépôt) |
| C. Tout le site derrière Cloudflare Access (domaine personnalisé devant GitHub Pages) | Tout | Une seule configuration | L'adresse `github.io` reste accessible tant que GitHub Pages publie : il faut déplacer l'hébergement ; tous les élèves doivent s'authentifier même pour réviser |
| D. Dépôt privé + Pages privé | Tout | Natif GitHub | Réservé aux comptes GitHub Enterprise ; chaque élève a besoin d'un compte GitHub |

Recommandation : **B** si la classe veut réserver l'emploi du temps, sinon **A** en assumant que ces informations sont publiques. Tant qu'aucune option n'est choisie et testée (requête non authentifiée refusée), le site doit continuer à dire que la page est visible par tous.

## 3. Secrets

| Secret | Où | Usage | Exposition |
|---|---|---|---|
| Jeton de session Pronote | `.pronote/session.json` en local (ignoré par Git, jamais committé) ; secret GitHub `PRONOTE_SESSION` | Synchro de l'emploi du temps et des devoirs | Donne accès au compte Pronote utilisé, pas seulement aux données lues par le script |
| Jeton GitHub `SECRETS_PAT` | Secret GitHub | Réécrire `PRONOTE_SESSION` après chaque synchro (Pronote renouvelle le jeton) | Utilisé dans une seule étape du workflow (`gh secret set`) |

Vérifications faites : aucun secret dans le dépôt ni dans le JavaScript livré (`grep` sur `dist/`), `.pronote/` est dans `.gitignore`.

### À faire par le titulaire du compte (non fait par le site)

1. **`SECRETS_PAT`** : utiliser un jeton *fine-grained* limité à ce seul dépôt, avec la seule permission « Secrets : read and write », et une date d'expiration (90 jours maximum). Le régénérer à l'expiration.
2. **Jeton Pronote** : en cas de doute (fuite, perte d'un appareil), changer le mot de passe Pronote, ce qui invalide les sessions, puis refaire `npm run sync:pronote` en local pour recréer `.pronote/session.json` et mettre à jour le secret.
3. Ne jamais copier le contenu de `.pronote/` dans un message, un ticket ou un fichier du dépôt.

## 4. Durcissements faits pendant la refonte

- Actions GitHub **épinglées par empreinte de commit** (SHA) dans `deploy.yml` et `sync-pronote.yml`, avec la version en commentaire. Pour mettre à jour une action : remplacer le SHA par celui du nouveau tag.
- Droits minimaux par job (déjà en place) ; `persist-credentials: false` sur la compilation.
- **Tests avant publication** : `npm test` (correcteur des quiz, réponses attendues, ancres) s'exécute avant `npm run build` dans `deploy.yml` ; un échec bloque le déploiement.
- Scripts lancés en root dans les TP Linux (`tp3_vm.sh`, `setup-lycee.sh`) : vérifications avant suppression, refus de s'exécuter hors du contexte prévu (voir les pages des TP).
- Adresse IP interne du lycée retirée des fichiers publiés (remplacée par `192.0.2.10`, adresse réservée à la documentation) ; login local remplacé par `eleve`.

## 5. Audit du 15 décembre 2026

Deux relectures complètes, en lecture seule : fuites d'informations (dépôt, historique Git, 148 PDF, images, zip, site en ligne) et code (XSS, bacs à sable, CSP, workflows, synchro). **Aucune faille critique** : aucun jeton, nom d'élève, note, absence ni chemin local publié ; textes Pronote affichés échappés ; `<Apercu>` isolé (`sandbox` sans `allow-same-origin`) ; `.pronote/` jamais suivi ni servi.

Corrigé le jour même :
- nom de compte (`/media/<login>/…`) dans le `login.html` du TP4 et dans le chapitre 04 de De Cecco (original rangé hors du site) ;
- synchro : `persist-credentials: false`, le jeton d'écriture n'est donné qu'à l'étape du commit (avant, du code tiers, pawnote et ses dépendances, tournait avec ce jeton sur le disque) ;
- `.playwright-mcp/` (captures locales) ajouté au `.gitignore` ;
- `&#039;` décodé dans les textes Pronote ; ancre d'URL mal formée (`#%E0`) qui cassait les scripts d'une page.

Limites connues, non corrigeables ici :
- **robots.txt** : servi sous `/bts-ciel/robots.txt`, donc ignoré par les robots (seul celui de la racine du domaine compte). Les pages HTML restent protégées par `noindex` ; les PDF, zip et `inventaire.csv`, non (GitHub Pages n'envoie pas d'en-tête `X-Robots-Tag`).
- **CSP** : `'unsafe-inline'` et `'unsafe-eval'` restent nécessaires tant que l'aperçu `<Apercu>` hérite de la politique de la page. Piste : page d'aperçu à part alimentée par `postMessage`.
- **Origine partagée** : tous les sites Pages du compte partagent `89hr474hht-rgb.github.io` (stockage du navigateur). Ne publier aucun autre site Pages sur ce compte.
- **Dépendances** : 5 alertes moyennes (`css-what` via `svgo`), utilisées seulement à la compilation. Attendre la mise à jour d'Astro, ne pas lancer `npm audit fix --force`.

À faire par le titulaire du compte GitHub (réglages, non modifiés par le site) : activer les alertes Dependabot, protéger `main` (pas de force-push), désactiver le wiki s'il ne sert pas, utiliser l'adresse `…@users.noreply.github.com` pour les commits, vérifier `SECRETS_PAT` (§3).

## 6. Ce qui reste dans l'historique Git

L'adresse IP interne et d'anciennes métadonnées de documents sont encore présentes dans **l'historique** du dépôt public (pas dans les fichiers actuels). Les retirer demande de réécrire l'historique (`git filter-repo`) et de forcer la publication : c'est irréversible pour les copies existantes et doit être décidé explicitement. Rien n'a été fait.
