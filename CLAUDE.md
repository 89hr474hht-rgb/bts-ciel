# Site de classe BTS CIEL — consignes pour Claude

Site **public mais non référencé** (noindex + robots.txt), lu par **toute la classe**.
Astro 7, contenu en Markdown, déployé sur GitHub Pages.

## Règles de contenu (importantes)

- Le site est **général, pour la classe** : jamais de données personnelles.
  - Pas de notes/moyennes, pas d'absences, pas de noms d'élèves, pas de contacts.
  - Pas d'infos sur l'élève qui maintient le site (devoir fait / pas fait, dispenses…).
  - Noms des profs : affichés (choix de la classe). Les sections Cours/TP/CR/Notes sont rangées
    par prof : mettre `prof: <clé>` (voir `PROFS` dans `src/site.config.ts`) dans chaque fichier.
- Ne jamais committer `.pronote/` (contient le jeton Pronote).
- Tout en français.

## Où va quoi

| Demande | Fichier |
|---|---|
| Devoir / contrôle / info / rappel ajouté à la main | `src/data/manuel.yaml` |
| Cours (chapitre) | `src/content/cours/<prof>-<NN>-<sujet>.mdx` + quiz `src/content/quiz/<même nom>.yaml` |
| TP (original ou mis à jour) | `src/content/tp/tpN-<sujet>.md` |
| Compte rendu | `src/content/comptes-rendus/<...>.md` |
| Ce qu'un prof a dit (hors Pronote) | `src/content/notes-profs/<date>-<sujet>.md` |
| Fichiers joints (PDF, docx, pkt, zip…) | `public/fichiers/<section>/` puis référencés dans `fichiers:` |

- TP : un dossier par TP `public/fichiers/tp/TPn/` (sujet PDF + `www/`). Les `TPn.zip` sont
  générés par `scripts/zip-tp.mjs` à chaque build : ne pas les committer. Toujours retirer le nom de l'élève des fichiers (ex. `pied.php`).
- Les modèles de frontmatter sont dans chaque dossier : `_modele.md` (ignorés par le site).
- Fichiers : `chemin` est relatif à `public/fichiers/` (ex. `tp/tp4-vlan-original.pdf`).
- TP mis à jour : garder l'original dans `fichiers:` et ajouter la nouvelle version ;
  mettre `version:` (ex. `"v2 — corrigée"`). Ne pas supprimer l'original.
- Matières : la liste (nom affiché, couleur Radix, alias Pronote) est dans `MATIERES` de
  `src/site.config.ts`. Utiliser un de ces noms dans `matiere:` ; ajouter un alias si besoin.
- Design : Geist / Geist Mono (Fontsource), couleurs Radix (`sand` + une couleur par matière),
  icônes Lucide (`@lucide/astro`). Pas de dégradés, pas d'emoji, tuiles `.tile`. Les scripts
  des pages s'exécutent sur `astro:page-load` (transitions de page activées).
- `src/data/edt.json` et `src/data/devoirs.json` sont **générés** par la synchro Pronote : ne pas les éditer.

## Cours (chapitres)

- **Toujours rédigés à partir du PDF du prof** (cours complet). Un cours = un chapitre d'un prof,
  numéroté (`chapitre: 1, 2…`). Modèle : `src/content/cours/_modele.mdx`.
- Le fichier contient `<Complet>…</Complet>` **puis** `<Resume>…</Resume>` (dans cet ordre : les
  titres `##` du complet donnent les ancres du sommaire et des conseils du quiz).
- Composants disponibles sans import : `<Retenir>`, `<Terminal>` (shell simulé : `fs`, `sorties`,
  `suggestions`), `<Apercu>` (HTML/CSS en direct, `dossier` pour les images).
- PDF : `public/fichiers/cours/<prof>/NN-sujet-complet.pdf` (`role: complet`) et `-resume.pdf`
  (`role: resume`). Le PDF du prof = le complet. Pour générer un PDF depuis la page :
  `?pdf=complet` ou `?pdf=resume` + Chrome headless `--print-to-pdf` (sur le site en ligne,
  les images des exemples ne chargent pas depuis localhost).
- Quiz `src/content/quiz/<id-du-cours>.yaml` : `themes` (titre + ancre = slug d'un `##` du complet),
  `quiz` (8–10 QCM rapides, l'essentiel) et `test` (10–15 questions plus dures, dont des `saisie`
  à taper : commandes, balises, adresses…). Questions utiles et ciblées uniquement, chaque question
  a une `explication`. Mettre entre guillemets les textes qui contiennent « : ».

## Ajout manuel (manuel.yaml)

```yaml
- id: 2026-12-04-controle-vlan     # unique : date + sujet
  type: controle                   # devoir | controle | info | rappel
  date: 2026-12-04                 # date limite / du contrôle
  matiere: Réseaux                 # optionnel
  titre: Contrôle sur les VLAN
  details: Revoir le TP4 et le cours 802.1Q.   # optionnel
```
Les éléments passés disparaissent seuls de l'accueil ; on peut nettoyer les vieux de temps en temps.

## Commandes

- `npm run dev` → http://localhost:4321
- `npm run build` → vérifie que tout compile avant de push
- `npm run sync:pronote` → synchro locale (nécessite `.pronote/session.json`)
- Après une modif : `npm run build`, puis commit + push sur `main` → déploiement automatique.
