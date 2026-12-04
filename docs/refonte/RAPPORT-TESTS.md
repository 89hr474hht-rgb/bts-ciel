# Rapport de tests de la refonte

3 et 4 décembre 2026, branche `refonte`. Tests faits sur le site **compilé** (`astro build` puis `astro preview`), dans le navigateur intégré (Chromium), sans application du Mac.

## 1. Tests automatiques

| Test | Commande | Résultat |
|---|---|---|
| Correcteur des réponses tapées (bash, C++, JS, PHP, CSS, HTML, regex, sorties) : équivalences acceptées, écritures qui changent le sens refusées, cas de l'audit | `npm test` (`tests/correcteur.test.ts`) | OK |
| Quiz : chaque réponse de référence acceptée par le correcteur, index des QCM valides, explications présentes, ancres des thèmes = titres réels du cours | `npm test` (`tests/quiz.test.ts`) | OK |
| Total | `npm test` | **14 suites, 0 échec** |
| Compilation | `npm run build` | **95 pages**, 0 erreur (2 avertissements : collections CR et notes vides, normal) |
| Fichiers référencés | script : chaque `chemin:` des cours, TP et ressources existe dans `public/fichiers/` | OK (seuls manquent les exemples des fichiers `_modele`, ignorés par le site) |
| Calculs de maths | scripts sympy des relecteurs (461 contrôles fiche complexes, 1031 + 89 contrôles existants) | OK |
| Calculs de physique | scripts Python (ordres de grandeur, exercices, lecture de Bode.xls) | OK |
| Code des exemples JS | exécutés avec Node par le relecteur Web | OK |

`npm test` est aussi lancé dans `deploy.yml` avant la compilation : un échec bloque la publication.

## 2. Tests dans le navigateur

| Parcours | Vérification | Résultat |
|---|---|---|
| Menu | Accueil, Apprendre, TP, Contrôles, Bibliothèque, Vie de classe, Aide ; barre du bas à 6 entrées sur téléphone (libellés entiers à 320 px) ; icônes Recherche et Aide | OK |
| Cours → par matière | `/cours/` et `/tp/` rangés par matière, puces par matière ; ancien lien `/cours/#neou` → matière C++ sélectionnée et défilement vers la partie du prof | OK |
| Page de cours | Fil d'Ariane Apprendre › matière ; prérequis ; bloc Statut ; liste des exercices ; lien direct `#exo-F14` ouvre l'onglet Exercices au bon endroit | OK |
| Chargement différé | Page « Nombres complexes » : **6 909 éléments au chargement au lieu de 137 725** (cours complet et exercices insérés à l'ouverture de l'onglet) ; figures interactives (graphes, plan complexe, oscilloscope, terminal Linux) lancées après insertion ; `?pdf=corriges` ouvre tous les corrigés | OK |
| Quiz | Réponse tapée avec espaces en trop acceptée ; réponse fausse : explication, « Revoir dans le cours » (ouvre le cours complet à la bonne partie), « Ma réponse est aussi juste » → lien de signalement pré-rempli avec la réponse | OK |
| Recherche | « tp4 » → les 3 TP 4, sujets originaux, corrigés et lots ; filtre « Corrigé » + « cpp » → corrigés C++ ; types affichés sur chaque résultat | OK |
| Signaler | Paramètres `page`, `question`, `type`, `reponse` pré-remplis ; message préparé ; lien de ticket GitHub pré-rempli | OK |
| Bibliothèque | Rangée par prof (6 sections, 50 cours, TP et contrôles + 2 lots de fiches) ; les 230 fichiers du CSV sont tous sur la page ; recherche (« sorties.cxx » ouvre le TP4 et filtre ses fichiers), filtres type et prof, `?prof=salamat-info,neou` depuis Apprendre C++, `?rubrique=controle` redirigé vers `?type=controle`, lien direct `#leroy-tp4-entrees-sorties` ; pas de débordement à 320, 375, 820, 1180 px ; inventaire CSV `/bibliotheque/inventaire.csv` ; l'ancienne adresse `/documents/` redirige | OK |
| Contrôles | Contrôle 4 (Linux) : 16 questions, barème total 20 ; brouillon et note gardés après rechargement ; score (juste = barème, en partie = moitié) ; « Recommencer » efface la clé de ce contrôle ; 4 terminaux lancés, `wc tall` affiche `26  57 528 tall` comme le sujet ; boutons d'auto-évaluation à 44 px sur téléphone ; aucune erreur console | OK |
| Révisions | Réglage des intervalles dans « S'entraîner » : enregistrement (`2, 4, 8`), refus d'une saisie invalide, retour aux valeurs par défaut ; seules des clés `bts-ciel:` sont écrites | OK |
| Lien vers une partie | Chargement de `/cours/salamat-info-03-boucles/#quand-lutilisateur-tape-nimporte-quoi` avec la préférence « Exercices » enregistrée : le cours complet s'ouvre à la bonne partie, 14 composants lancés. Le même lien suivi **sans rechargement** ne faisait rien : corrigé (écoute de `hashchange`) puis revérifié | OK après correction |
| TP C++ de A. Salamat | TP1 à TP5 : aucun lien vers un corrigé (contrôle des liens de chaque page) ; pages de B. Neou : corrigés présents | OK |
| Console | Aucune erreur JavaScript sur les pages testées | OK |

## 3. Responsive et accessibilité

- **Débordement horizontal** : 90 pages (toutes les pages de cours, TP, matières et rubriques) testées à **320, 375, 820 et 1180 px**. Après correction (notes de fichiers et listes de préparation qui contenaient des noms longs), **0 page ne déborde**. Les pages modifiées en dernier (TP C++, « S'entraîner », chapitres C++) ont été recontrôlées à 320 px.
- **Zones de toucher** (émulation tactile, 375 px) : boutons, puces, onglets, sélecteurs, champs, fil d'Ariane et suggestions du terminal portés à **44 px minimum**. Restent sous 44 px : des liens dans du texte (exception admise) et le lien « Aller au contenu » (43 px, visible seulement au clavier).
- Consigne « Touche un élément » seulement sur écran tactile, « Clique sur » à la souris.
- Lien d'évitement « Aller au contenu » ; zones principales étiquetées.

## 4. Confidentialité

- Recherche dans tous les fichiers publiés (texte des PDF compris) : aucun nom d'élève, aucune adresse e-mail, aucun chemin personnel, plus d'adresse IP interne.
- Aucun secret dans le JavaScript livré ni dans le dépôt ; `.pronote/` non suivi par Git.
- Seule trace relevée : le nom d'une personne tierce dans les métadonnées de 5 sujets originaux (voir `DECISIONS-ET-LIMITES.md`, D6).

## 5. PDF régénérés depuis les pages corrigées

54 PDF « version du site » régénérés (Chrome sans interface, vue `?pdf=`) : maths (cours, résumés, énoncés, corrigés des deux chapitres), physique (cours et résumés), web (cours et fiches des 6 chapitres), Linux (6 résumés), C++ (cours, résumés, énoncés et corrigés des 6 chapitres des deux groupes). Contrôle du texte : les questions du devoir maison restent « non publiées », aucune adresse locale, la règle « impair : `n % 2 != 0` » et la partie sur les saisies invalides présentes.

## 5 bis. Défaut trouvé et corrigé le 4 décembre

Le lien « Aller au contenu » (pour le clavier) s'imprimait en bouton noir dans les **56 PDF** générés pendant la refonte. Il est maintenant masqué à l'impression et dans les vues `?pdf=` ; les 54 PDF de cours et les 2 PDF du contrôle ont été régénérés. Contrôle : plus aucun PDF du site ne contient ce texte.

## 6. Non testé

Voir `DECISIONS-ET-LIMITES.md` §3 (matériel de la salle, VM Debian, PHP, Pronote réel, Safari / iPhone réel, lecteur d'écran).
