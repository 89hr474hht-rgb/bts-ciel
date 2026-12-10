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
| Devoir Pronote à réécrire au propre | `src/data/devoirs-reecrits.yaml` |
| Cours (chapitre) | `src/content/cours/<prof>-<NN>-<sujet>.mdx` + quiz `src/content/quiz/<même nom>.yaml` |
| TP (original ou mis à jour) | `src/content/tp/tpN-<sujet>.md` (De Cecco) ou `<prof>-tpN-<sujet>.mdx` |
| Contrôle rendu, à corriger | `src/content/controles/<prof>-<NN>-<sujet>.mdx` + PDF `public/fichiers/controles/<prof>/` |
| Compte rendu | `src/content/comptes-rendus/<...>.md` |
| Ce qu'un prof a dit (hors Pronote) | `src/content/notes-profs/<date>-<sujet>.md` |
| Fichiers joints (PDF, docx, pkt, zip…) | `public/fichiers/<section>/` puis référencés dans `fichiers:` |

- TP : un dossier par TP `public/fichiers/tp/TPn/` (De Cecco) ou `public/fichiers/tp/<prof>/TPn/` (autres profs).
  Les numéros sont propres à chaque prof. Sujet manquant : `absent: true` (carte « Document absent », sans page).
  Les `TPn.zip` sont générés par `scripts/zip-tp.mjs` à chaque build : ne pas les committer. Toujours retirer le nom de l'élève des fichiers (ex. `pied.php`).
- Contrôles (`/controles/`) : **retranscrire les questions seules**, jamais la copie d'un élève (photo, nom, réponses, note,
  remarques du prof sur la copie) ; ne pas publier la photo. Composants : `<Question n="Q1 A" points={1}>` avec `<Correction>`
  dedans, `<Encadre>` pour les données encadrées, `<Terminal bash>` dans `<details class="ctrl-essai">` pour vérifier ; bilan dans
  `<div class="ctrl-bilan">` (absent du PDF du sujet). PDF : `?pdf=sujet` et `?pdf=corrige`. Vérifier chaque réponse en l'exécutant.
  Un contrôle pas encore passé par tout le monde (autre groupe) ne se publie pas. Modèle : `src/content/controles/_modele.mdx`.
- Les modèles de frontmatter sont dans chaque dossier : `_modele.md` (ignorés par le site).
- Fichiers : `chemin` est relatif à `public/fichiers/` (ex. `tp/tp4-vlan-original.pdf`).
- **Toujours mettre les documents originaux du prof** quand ils existent (cours et TP, tous les profs), en plus des
  versions refaites : `origine: prof`, `refait` ou `copie` (copie d'un original modifiée : masquage, fichier complété ;
  `note:` obligatoire) sur chaque fichier, et `nature:` (sujet, depart, cours, fiche, corrige, complement, script, lot).
  Ne jamais modifier un original : écart ou erreur → encadré `<Ecart document="…" dit="…">` sur la page ; original retiré →
  `/Volumes/SSD-H/BTS CIEL - Originaux retirés du site/`. Inventaire calculé : `src/lib/documents.ts` (page `/bibliotheque/` rangée par prof puis cours / TP / contrôle entiers via `bibliotheque()` ;
  un fichier est rangé dans la page de son dossier : `tp/…` dans le TP, `cours/…` dans le chapitre ;
  `/bibliotheque/inventaire.csv` ; `/documents/` redirige).
- Statut d'un cours ou d'un TP (bloc « Statut ») : `sources`, `verification`, `aVerifier`, et `prerequis` (cours),
  `preparation` / `securite` / `seance` (TP). Ne jamais écrire qu'un contenu est validé par un prof.
  Les PDF refaits viennent de ~/Desktop/<PROF> : les relire avant publication (pas de « ton compte rendu », de prénom
  d'élève, de réglage perso) ; sinon en refaire une version neutre à partir du `.md`.
- TP mis à jour : garder l'original dans `fichiers:` et ajouter la nouvelle version ;
  mettre `version:` (ex. `"v2 — corrigée"`). Ne pas supprimer l'original.
- Matières : la liste (nom affiché, couleur Radix, alias Pronote) est dans `MATIERES` de
  `src/site.config.ts`. Utiliser un de ces noms dans `matiere:` ; ajouter un alias si besoin.
- Menu : une icône Lucide par rubrique, la même en haut et dans la barre d'onglets (`menu` de `Base.astro`) ; de 761 à 1100 px, icônes seules sauf l'onglet actif. En-tête et barre d'onglets du téléphone en verre (`--verre*`, `backdrop-filter`, reflets en `box-shadow` inset, pas de dégradé) avec une bulle sous l'onglet actif (`src/lib/bulle.ts`, attribut `data-bulle`, effet « jelly » via `scale`).
  Écrire seulement `backdrop-filter` (le préfixe `-webkit-` est dans un `@supports` à part, sinon le minifieur supprime la version standard).
- Design : Geist / Geist Mono (Fontsource) ; seule exception, la Bibliothèque (titre de l'ouverture et noms des profs) en Source Serif 4 (Fontsource, OFL, importée dans `BibIntro.astro` seulement ; contenu : barre de recherche en verre collante `.bib-barre`, un rang `.bib-rayon` par prof, lignes dépliables `.bib-u`, index des profs à droite `.bib-index`, masqué ≤ 1020 px ; en-tête caché (`.topbar.cache`, `:root.sans-entete` → `--bib-h: 0`) dès que la barre collante arrive en haut ; pas d'`overflow-x` sur `body`, sinon l'en-tête ne reste plus en haut ; filtres animés par `basculer()` de `src/lib/repli.ts` ; icônes de la liste en masque CSS `.bib-ic`, pas en SVG Lucide, pour alléger la page), couleurs Radix (`sand` + une couleur par matière),
  icônes Lucide (`@lucide/astro`). Pas de dégradés (exceptions voulues par la classe, seulement sur l’accueil, Mon espace et l’ouverture de la Bibliothèque : fond de l'accueil : particules `src/lib/particules.ts` en haut de page sur toute la largeur (canevas `.acc-particules`, arrêtées hors de l'écran), qui s'effacent par un dégradé (`mask-image`) vers le fond du site, d'après « Fluid Particles Background » de 21st.dev réécrit sans React) ; haut de « Mon espace » : dégradé animé WebGL 2 `src/lib/degrade.ts` (d'après « Animated Gradient » de 21st.dev, préréglage Prism, réécrit sans React ; canevas `.vdc-fond` sur toute la largeur, couleurs selon le thème, demi-résolution, arrêté hors de l'écran, puis fondu `mask-image` vers le fond du site) ; ouverture de la Bibliothèque : onde WebGL `src/lib/onde.ts` (d'après « Shader Animation » de 21st.dev, jouée une fois, puis figée en image et contexte WebGL libéré) dans `BibIntro.astro`, avec en-tête `.sur-noir` et flèche « jelly » après 5 s sans bouger, pas d'emoji, tuiles `.tile`. Les scripts
  des pages s'exécutent sur `astro:page-load` (transitions de page activées).
- Accueil (`src/pages/index.astro`) : en haut, les particules sur toute la largeur derrière `.acc-scene` (canevas `.acc-particules` placé hors de tout bloc positionné : largeur de la fenêtre sans débordement ; hauteur calée sur `.acc-scene` + 240 px, puis fondu) ; le reste sur fond uni, chaque bloc dans son cadre (titre de section au-dessus). Ordre : `Entete` (grande date, chiffres, point du jour calculé par `src/lib/briefing.ts`, bloc entouré d'une lumière douce qui tourne, blanche en sombre et foncée en clair : `.acc-lueur`, `offset-path`), `AFaire` (« À venir » : semaine → jour → élément ; étiquette de type colorée `.av-type`, filtres `[data-f]` avec compteurs,
  apparition par `basculer()`, détail `[data-plus]` déplié en douceur, survol de tout l'`li.av` avec trait `--av-c` de la couleur du type, au-delà de 13 jours derrière « Afficher la suite » (pilule qui rebondit, `suite-jelly`) ; aussi sur Mon espace), `Edt` (grille fixe ; toutes les semaines dans la page, `data-s` = semaine, `data-cle` = cours : au changement de semaine, fondu flou des seuls cours qui changent ; téléphone : un jour en liste avec pauses, glisser pour changer de jour ; en direct : cours en cours / prochain, ligne « maintenant » ; contrôles et oraux d'« À venir » marqués ; aussi sur Mon espace), puis Réviser, Derniers ajouts et Profs. Peu de cadres : titres de section + tuiles cliquables.
- Menu : Accueil, Cours (nom affiché ; adresse `/apprendre/` puis `/apprendre/<matière>/`, matières = `DISCIPLINES` de `site.config.ts`), TP,
  Contrôles (`/controles/`), Bibliothèque (`/bibliotheque/`), Mon espace (nom affiché ; adresse `/vie-de-classe/`), Aide (`/aide/`, `/signaler/`) ; CR et Notes seulement s'ils ont du contenu.
  Pages Cours (`/apprendre/` et `/apprendre/<matière>/`), TP (`[section]/index.astro`) et Contrôles : même gabarit « rubrique » (`src/components/rubrique/` :
  `RubTete` = titre, chiffres clés, onglets Cours/TP/Contrôles dont la pastille glisse d'une page à l'autre par `transition:name` ; `RubFiltres` ; `RubGroupe` = fiche de la matière
  collante à gauche + `ol.rub-liste` de `li.rub-ligne` ; `RubEtapes` = méthode en étapes ; `Anneau` = dernier score). Filtres en fondu flou + `basculer()`, anneaux : `src/lib/rubrique.ts`.
  Mon espace (`src/pages/vie-de-classe.astro`) : sur le fond animé, `vdc/Connexion.astro` (« Se connecter » : le bouton s'agrandit en fenêtre `<dialog>` au milieu,
  qui affiche seulement « En maintenance » ; aucune connexion ni formulaire), `vdc/Tete.astro` (date, carte « Maintenant » : cours en cours avec barre
  d'avancement ou prochain cours ; trois chiffres cliquables ; « La journée » : cours d'un jour en liste avec pauses, pastille qui glisse sur les jours,
  glisser pour changer de jour) ; barre de navigation collante en verre `.vdc-nav` (pastille qui suit la partie lue) ; puis `AFaire`, `vdc/Relief.astro`
  (« Les semaines à venir » : niveaux 0–4 calculés dans `src/lib/vdc.ts`, détail du jour, « Voir dans À venir »), `vdc/Matieres.astro` (une barre par matière,
  `scaleX` animé) et `Edt`. Heure de Paris calculée dans le navigateur.
  Recherche globale : `/recherche/`. `/cours/` et `/tp/` sont rangés par matière (ancien lien `#<prof>` accepté).
  Scores des quiz : `src/lib/scores.ts` ; révisions espacées : `src/lib/revisions.ts`. Page 404 : `404.astro`.
- Historique : toute modification visible s'ajoute à `CHANGELOG.md` (date, ressource, correction, motif, vérification) ;
  il est affiché dans l'Aide (`#versions`). Sécurité et accès : `docs/SECURITE.md`. Projet de connexion avec son compte Pronote (rien en place, décisions à prendre) : `docs/CONNEXION.md`.
- Responsive : tout est regroupé **en fin** de `global.css` (téléphone ≤ 760, tablette ≤ 1020,
  tactile `pointer: coarse`, paysage `max-height: 500px`). Vérifier 320, 375, 820 et 1180 px.
- Scripts `is:inline` dans une page : ajouter `data-astro-rerun` (sinon pas relancés en navigation).
- Composants interactifs des cours : se lancer avec `surPage('[data-x]', init)` (`src/lib/widgets.ts`) et non sur
  `astro:page-load` seul : le cours complet et les exercices sont dans un `<template>` inséré à l'ouverture de l'onglet.
- `src/data/edt.json` et `src/data/devoirs.json` sont **générés** par la synchro Pronote : ne pas les éditer.

## Cours (chapitres)

- **Toujours rédigés à partir du PDF du prof** (cours complet). Un cours = un chapitre d'un prof,
  numéroté (`chapitre: 1, 2…`). Modèle : `src/content/cours/_modele.mdx`.
- Le fichier contient `<Complet>…</Complet>` **puis** `<Resume>…</Resume>` (dans cet ordre : les
  titres `##` du complet donnent les ancres du sommaire et des conseils du quiz).
- Composants disponibles sans import (props documentées en tête de chaque fichier de
  `src/components/cours/`) : `<Retenir>`, `<Verifie question="…">réponse</Verifie>`,
  `<Terminal>` (shell simulé : `fs`, `sorties`, `suggestions` ; avec `bash`, vrai mini-bash de
  `src/lib/shell.ts` : droits, comptes, tubes, scripts), `<Script>` (éditeur de script bash), `<Apercu>` (HTML/CSS/JS en direct,
  `dossier` = base des chemins, ex. `tp/TP1/www`), `<Regex>` (testeur de regex),
  `<Requete>` (simulateur GET/POST/AJAX, `logins` pour simuler login.php).
- `tp: [N]` dans le frontmatter = TP liés : affichés en haut du cours, et le TP renvoie au cours.
- Ressources d'un prof (ex. fiche de révision globale) : `ressources` dans `PROFS` (site.config.ts).
- PDF : `public/fichiers/cours/<prof>/NN-sujet-complet.pdf` (`role: complet`) et `-resume.pdf`
  (`role: resume`). Le PDF du prof = le complet. Pour générer un PDF depuis la page :
  `?pdf=complet` ou `?pdf=resume` + Chrome headless `--print-to-pdf` (sur le site en ligne,
  les images des exemples ne chargent pas depuis localhost).
- Maths et physique : `$…$` / `$$…$$` **écrits en code** (accents graves) = formules KaTeX (`Maths.astro`) ; dans les props et le quiz, `$…$` directement.
  Composants : `<Graphe>` (courbe interactive), `<Variations>` (tableau de signes/variations), `<PlanComplexe>`. Dessins : `src/lib/{graphe,variations,plan}.ts`, calcul : `src/lib/calc.ts`.
- Exercices corrigés : `src/content/exercices/<id-du-cours>.mdx` avec `<Serie>`, `<Exo n titre niveau>`, `<Corrige>` → onglet « Exercices ».
  PDF : `?pdf=enonces` (fiche refaite) et `?pdf=corriges`. Quiz de maths : `maths: true` (formules, clavier de symboles), `expr` = toute écriture équivalente acceptée,
  `graphe` / `tableau` / `plan` = figure. Quiz = définitions du cours ; test blanc = cas d'exercices.
- Physique : `<Oscillo>`, `<CircuitRC>`, `<Bode>`, `<Dephasage>`, `<Masse>`, `<EchelleLog>`, `<Decibel>`, `<Signal>`, `<Diviseur>`, `<Facade>`, `<Hauteur>`, `<Reservoir>`, `<Balancoires>`
  (cadre `FigPhys`). C++ : `<Cpp>` (éditeur exécutable et pas à pas, interpréteur `src/lib/cpp.ts`), `<Memoire>`, `<Deroule>`, `<Compilation>`.
- Révision temporaire d'un contrôle (exceptionnel, sur demande) : un cours `<prof>-NN-revision-<sujet>.mdx` avec `brouillon: true`
  et `jusqua: AAAA-MM-JJTHH:MM:SS+01:00` (+ quiz et exercices du même nom). Absent des listes ; page, entraînement et tuile
  d'accueil publiés jusqu'à `jusqua` (masqués ensuite par `src/lib/temporaire.ts`, plus générés à la compilation suivante).
  Révision de plusieurs chapitres : `chapitre: 0` (affichée « Révision », « Chapitres 1–4 »). Seulement ce qui a été fait en classe. Supprimer les trois fichiers après le contrôle (et ses PDF dans `public/fichiers/cours/<prof>/` s'il y en a).
- Deux matières pour un même prof = deux clés (`salamat` physique, `salamat-info` C++ ; `de-cecco` web, `de-cecco-physique` physique) : TP et chapitres restent séparés.
- Ne jamais publier les réponses d'un TP noté ou d'un DM à rendre **chez le prof qui le note** (ex. TP C++ de Salamat).
  NEOU (`neou`, C++, mêmes sujets que Salamat + TP6) : rien n'est à rendre, tout est publié (sujets refaits, corrigés, programmes corrigés).
  Exception décidée le 6 décembre 2026 : le corrigé du DM de maths (nombres complexes, El Handouz, exercices 2 et 3 de la fiche) est publié.
  Exception décidée le 7 décembre 2026 : la correction du TP2 de physique de Salamat (dipôles RC, Bode) est publiée sur la page du TP2 (`#correction`) et en PDF (`tp/salamat/TP2/corrige/`).
  Exception décidée le 10 décembre 2026 : la correction complète du TP7 de C++ de Salamat (statistiques de températures) est publiée sur la page du TP7 (`#correction`), en PDF et en `.cpp` (`tp/salamat-info/TP7/corrige/`).
- Quiz `src/content/quiz/<id-du-cours>.yaml` : `themes` (titre + ancre = slug d'un `##` du complet),
  `quiz` (8–10 QCM rapides, l'essentiel) et `test` (10–15 questions plus dures, dont des `saisie`
  à taper : commandes, balises, adresses…). Questions utiles et ciblées uniquement, chaque question
  a une `explication`. Mettre entre guillemets les textes qui contiennent « : ».
  `langage:` (fichier ou question : bash, cpp, js, php, css, html, regex, sortie, texte) choisit le correcteur des
  `saisie` (`src/lib/correcteur.ts`) ; `motifs` pour les variantes, `indice`, `explications` (une par choix).
  Lancer `npm test` après toute modification de quiz (il vérifie que chaque réponse attendue est acceptée).

## Ajout manuel (manuel.yaml)

```yaml
- id: 2026-12-04-controle-vlan     # unique : date + sujet
  type: controle                   # devoir | controle | oral | info | rappel
  date: 2026-12-04                 # date limite / du contrôle
  matiere: Réseaux                 # optionnel
  prof: leroy                      # optionnel : clé du prof (PROFS) → nom affiché
  titre: Les VLAN                  # le type est affiché à part : ne pas écrire « Contrôle sur… »
  details: Revoir le TP4 et le cours 802.1Q.   # optionnel
  points: ["Consigne 1", "Consigne 2"]          # optionnel : consignes, une par ligne
  apreciser: true                  # optionnel : infos incomplètes → étiquette « À préciser »
  liens:                           # optionnel : liens donnés par le prof
    - { nom: Fiche d'exercices, url: "https://…" }
```
- Les cartes « À faire » pointent **seules** vers les cours / TP / entraînements du même prof et de la même matière (n° de TP cité, mots du titre
  ou `tags` du chapitre). Pour choisir soi-même : `voir: [{ nom, lien: "cours/…", type: cours|tp|quiz }]`.
- Reformuler proprement ce que dit l'élève ; si une info manque, l'écrire (« contenu pas encore
  précisé ») et mettre `apreciser: true`, mais toujours signaler un contrôle.
- Devoirs Pronote : les réécrire dans `devoirs-reecrits.yaml` (titre court, `details`, `points`), rattachés au texte
  d'origine + la date car les identifiants changent à chaque synchro. Garder toutes les infos du prof. Texte modifié par
  le prof = retour automatique au texte de Pronote : refaire la réécriture. Liste commune aux deux tuiles : `src/lib/afaire.ts`.
- Devoirs Pronote : la synchro ajoute le prof, les liens et le nom des fichiers joints. Les fichiers
  ne sont PAS recopiés sur le site public (droits d'auteur) : `telechargerFichiers` reste à false.
Les éléments passés disparaissent seuls de l'accueil ; on peut nettoyer les vieux de temps en temps.

## Commandes

- `npm run dev` → http://localhost:4321
- `npm run build` → vérifie que tout compile avant de push
- `npm run sync:pronote` → synchro locale (nécessite `.pronote/session.json`)
- Après une modif : `npm run build`, puis commit + push sur `main` → déploiement automatique.
