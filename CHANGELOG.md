# Historique des versions

Ce qui change sur le site, du plus récent au plus ancien. Pour chaque modification : la ressource, la nature de la correction, son motif et la vérification faite. Une erreur à signaler ? Page « Signaler une erreur ».

## 18 décembre 2026 — Mini-projet web de E. De Cecco : mode d'emploi complet

Motif : sujet du mini-projet distribué par E. De Cecco, transmis par la classe ; le projet commence à la rentrée.

- **Nouvelle page « Mini-projet web »** (rubrique TP) : le projet en bref, les exigences communes à tous les projets (connexion, comptes, validation par mail, comptes admin et gestionnaire, cybersécurité, ergonomie, évolutivité, script SQL), les 10 sujets avec la répartition des tâches du planning du prof (élèves E1 à E4, semaines S1 à S7), le planning semaine par semaine, ce qu'il faut rendre (zip et compte rendu PDF), une méthode pas à pas et une liste de sécurité à cocher. Le sujet et le planning du prof sont joints, à l'identique.
- **Accueil** : une tuile « Mini-projet web » tout en haut, jusqu'à la fin du projet ; et dans « À venir », le début du projet au mercredi 6 janvier.
- **Écarts signalés** : 10 projets décrits pour 9 annoncés, groupes de 4 dans le planning, fichiers cités mais non fournis, feuilles « CV » et « ressource_doc » du planning recopiées d'autres projets.

Vérification : planning lu cellule par cellule (couleur = élève, colonne = semaine), deux lignes décalées recalées ; date du premier cours de web recoupée avec l'emploi du temps Pronote ; site compilé et vérifié à 375 et 1180 px.

## 18 décembre 2026 — Nouveau TP9 de E. De Cecco : concevoir une base de données

Motif : sujet du TP9 distribué par E. De Cecco, transmis par la classe.

- **Nouveau TP9 « Concevoir une base de données (films et cinémas) »** : sujet, cours « Conception des BdD » et fichier `insertion_donnees.sql` du prof, copiés à l'identique (sauvegarde des originaux sur le disque du site).
- **Mode d'emploi en 8 étapes** : repérer les entités et les associations, poser les cardinalités, passer aux tables, écrire le script, l'implanter, écrire et tester les requêtes.
- **Écarts signalés** (les originaux ne sont pas modifiés) : dates du fichier fourni au format JJ-MM-AAAA, refusées par une colonne `DATE` ; questions sur les cinémas sans aucune donnée de cinéma ; questions 10 et 13 coupées par la numérotation, question 12 identique à la 9 ; dans le cours, clé étrangère de la table `Compte` qui ne marche pas, plage de `TINYINT`, type `DATESTAMP` (c'est `TIMESTAMP`), format de `TIME`.
- **Corrigé** (TP non noté à notre connaissance) : MCD dessiné, tables, script SQL avec deux utilisateurs aux droits limités, copie du fichier du prof avec les dates corrigées, cinémas et séances d'exemple (inventés, signalés comme tels), et les 14 requêtes avec leurs résultats.

Vérification : tout exécuté avec MariaDB 13.1 (script lancé deux fois, données chargées, 14 requêtes lancées avec l'utilisateur en lecture seule, résultats recopiés) ; droits, clés primaires et étrangères, `ENUM` et pièges des requêtes testés ; exemples SQL du cours testés ; site compilé.

## 18 décembre 2026 — TP8 de E. De Cecco : compte rendu et fichiers à rendre

Motif : demande de la classe (le TP8, non noté, est à rendre avant les vacances).

- **Nouvelle partie « Rendre le TP »** sur la page du TP8 : ce qu'il faut envoyer, où sont rangés les fichiers (le sujet ne donne aucune consigne : la structure du dossier distribué est gardée, scripts SQL dans `www/SQL/`), où sont les commentaires demandés dans le code, et quoi vérifier avant d'envoyer.
- **Zip « À rendre »** (`TP8-rendu.zip`, généré à la compilation) : le compte rendu (PDF et Word, 3 pages, nom à compléter) et le dossier `www` complet. Celui-ci est identique au dossier distribué, sauf les 4 fichiers complétés et commentés (`login.php`, `creation_compte.php`, `SQL/creation_db.sql`, `SQL/insertion_users.sql`). Le script `zip-tp.mjs` fabrique désormais `TPn-rendu.zip` pour tout dossier `TPn/rendu`.

Vérification : dossier à rendre exécuté avec PHP 8.6 et MariaDB 13.1 (scripts SQL lancés deux fois, 3 comptes et 9 relevés chargés, `eleve` sans accès aux autres bases ; site : connexion des 3 comptes, mauvais mot de passe, login inconnu, deux injections SQL refusées, création de compte puis connexion, login déjà pris, longueurs 2 et 9 refusées) ; syntaxe PHP vérifiée ; comparaison avec le dossier distribué (4 fichiers différents) ; métadonnées du PDF et du Word sans nom ; site compilé.

## 17 décembre 2026 — À venir : contrôle de C++ de la rentrée précisé

Motif : information donnée en cours, transmise par la classe.

- **C++ (A. Salamat et B. Neou)** : le contrôle est confirmé le jeudi 7 janvier, jour de la rentrée ; programme : tout le C++ vu en cours et en TP, sauf les pointeurs. L'étiquette « À préciser » est retirée et la carte renvoie aussi aux chapitres de M. Salamat.

Vérification : date recoupée avec l'emploi du temps Pronote (cours d'informatique le jeudi 7 janvier de 15 h 25 à 17 h 18) ; site compilé.

## 15 décembre 2026 — TP : TP5 de J.-M. Leroy, suite « Bash et SQLite »

Motif : sujets TP5a et TP5b du prof transmis par la classe, absents du site.

- **Nouvelle page TP** « TP5 (suite) — Bash et SQLite » : découverte de SQLite et du SQL (TP5a), puis l'outil bash `manage_db.sh` qui crée et remplit une base de comptes et de groupes depuis des fichiers CSV (TP5b). Corrigé proposé pour chaque question, non officiel.
- Fichiers : les deux sujets et la fiche « Syntaxe SQL » du prof, `groupes.csv`, et les scripts du corrigé.
- `comptes.csv` : le fichier du prof contient les noms de vrais élèves ; le site publie une copie au même format avec des noms inventés.
- Cinq erreurs du sujet signalées (encadrés « Écart ») : shebang `!#`, `valeur=l0`, variable `world`/`word`, découpage des lignes dans `add_users_csv`, noms des tables.
- La page du TP5 (scripts bash) renvoie vers cette suite.

Vérification : toutes les requêtes SQL rejouées avec sqlite3 ; les quatre scripts lancés sur un fichier au format `/etc/passwd` de Debian et sur les CSV (3 groupes, 21 comptes, 21 liaisons). Tests faits avec le bash 3.2 de macOS, pas sur Debian.

## 15 décembre 2026 — Contrôles : évaluation de physique de A. Salamat corrigée

Motif : évaluation « Électricité générale + Bode » passée ce matin par les deux groupes ; sujet transmis par la classe.

- **Nouvelle page dans Contrôles** : le sujet refait au propre (parties A à D et le bonus), avec toutes les figures redessinées (deux oscillogrammes, schéma de la partie B, quatre diagrammes de Bode, signal CPL, montages de la partie D), puis une correction simple sous chaque question. Ni photo ni copie d'élève.
- PDF du sujet (questions seules) et du corrigé.
- Sur le sujet, « R4 » est écrit deux fois : le site retient R5 = 2,2 kΩ (encadré « Écart »).
- Pages des contrôles : les formules `$…$` s'affichent aussi dans les contrôles de maths et de physique ; la barre de score ne dépasse plus 100 % avec un bonus.

Vérification : chaque calcul refait (la loi des mailles redonne 24 V) ; lectures des oscillogrammes recoupées par le filtre RC (rapport des amplitudes = cosinus du déphasage) ; site compilé, page et PDF relus.

## 15 décembre 2026 — Audit de sécurité

Motif : audit complet demandé par la classe.

- **TP4 (De Cecco)** : le `login.html` publié chargeait son script par un chemin de clé USB contenant un nom de compte ; le chemin est remplacé par `static/js/login.js` (copie signalée sur la page du TP, original conservé hors du site). Le même chemin est masqué dans le chapitre 04.
- **Synchro Pronote** : le droit d'écrire dans le dépôt n'est plus disponible pendant la récupération des données, seulement au moment d'enregistrer.
- Apostrophes des devoirs Pronote (`&#039;`) affichées correctement à la prochaine synchro ; un lien avec une ancre mal formée ne casse plus la page.

Vérification : deux relectures indépendantes (fichiers publiés, métadonnées de 148 PDF et des images, historique Git, site en ligne, code) ; aucune faille critique, aucune donnée personnelle trouvée. Détail et limites dans `docs/SECURITE.md`.

## 15 décembre 2026 — À venir : semaine avant les vacances et rentrée

Motif : informations données en cours, transmises par la classe.

- **Web (E. De Cecco)** : contrôle possible sur HTML, CSS, JavaScript et PHP, annoncé pour le jeudi 17 décembre (date à confirmer : pas de cours de ce prof ce jour-là sur Pronote) ; TP8 (PHP et MySQL) à finir et à rendre avant les vacances.
- **Exposé en anglais (J. Leroy, R. Kyte)** : passage du mardi 15 décembre reporté au mardi 5 janvier.
- **Culture générale (A. Inocencio)** : l'évaluation du 5 janvier (Pronote) porte sur tout depuis le début de l'année ; une rédaction est possible.
- **CCF d'informatique (J. Leroy)** : dans la première semaine de la rentrée, date à confirmer ; savoir refaire les TP.
- **C++ (A. Salamat, B. Neou)** : gros contrôle au premier cours d'informatique de la rentrée, peut-être le jeudi 7 janvier ; contenu pas encore connu.

Vérification : dates comparées avec Pronote (devoirs et emploi du temps) pour ne rien mettre en double ; site compilé.

## 11 décembre 2026 — Bouton « Se connecter » plus fluide

Motif : signalé par la classe (animation saccadée, bugs à la fermeture).

- La fenêtre ne change plus de taille pendant le mouvement : elle part de la forme du bouton et s'agrandit d'un seul geste ; le texte du bouton s'efface pendant que « En maintenance » apparaît.
- Fermeture : le voile derrière la fenêtre disparaît en douceur (il disparaissait d'un coup).
- Un clic pendant le mouvement le fait repartir dans l'autre sens, sans saut.

Vérification : ouverture et fermeture suivies image par image (×, Échap, clic à côté, clic en plein mouvement), aucune erreur dans la console.

## 10 décembre 2026 (nuit) — Mon espace refait

Motif : demande de la classe (page plus simple, plus lisible, plus fluide ; fond animé en haut ; bouton « Se connecter » qui s'ouvre).

- **Fond animé** en haut de la page, sur toute la largeur, qui s'efface en douceur vers le fond du site (pas de coupure nette). Couleurs adaptées au thème clair et au thème sombre ; arrêté quand on descend dans la page ou que l'onglet est caché ; image fixe si « Réduire les animations » est activé.
- **Se connecter** : au clic, le bouton s'agrandit en fenêtre au milieu de l'écran, qui affiche « En maintenance ». Aucune connexion pour l'instant. Fermeture par ×, Échap ou clic à côté.
- **Haut de page** plus simple : la carte « Maintenant » (cours en cours avec sa barre d'avancement, ou prochain cours, avec la salle et le prof), trois chiffres cliquables, et « La journée » : les cours d'un jour en liste, avec les pauses et les cours annulés ou changés. Le cadran circulaire est retiré.
- **Navigation** : barre collante en haut de l'écran (Aujourd'hui, À venir, Semaines, Matières, Emploi du temps), la pastille suit la partie lue.
- **Heures par matière** : une barre par matière, de la plus présente à la moins présente, au lieu d'une seule barre découpée.

Vérification : page compilée et parcourue à 320, 375, 820 et 1024 px, thèmes clair et sombre, sans débordement ni erreur dans la console ; fenêtre « En maintenance » centrée, fermée par Échap et par × ; changement de jour et de semaine vérifiés.

## 10 décembre 2026 (soir) — Correction du TP7 de C++ (A. Salamat)

Motif : demande de la classe (exception à la règle des TP notés de A. Salamat, décidée le 10 décembre).

- **Page du TP7**, section « Correction proposée par le site » : réponse à chaque question (Q1 à Q6) avec le code et ses explications, programme complet à lancer sur la page, quatre jeux d'essai avec les résultats attendus, console attendue, tableau des erreurs fréquentes. Lien vers la correction en haut de la page.
- **Fichiers** : correction en PDF et programme corrigé `07-Temperatures_statistique.cpp` (dossier `corrige`, aussi dans le zip du TP). Écrits par le site, pas des corrigés du prof.

Vérification : programme compilé avec clang++ (`-Wall -Wextra`, aucun avertissement) et exécuté avec trois jeux d'essai ; moyenne, variance et écart-type recalculés avec Python : identiques ; mêmes sorties dans l'éditeur du site ; `npm test` réussi ; PDF relu page par page. Pas testé avec g++ sous Linux.

## 10 décembre 2026 — TP7 de C++ (A. Salamat) : statistiques de températures

Motif : nouveau sujet distribué par le prof.

- **Page du TP7** : sujet du prof (PDF, sans modification) et zip ; les six questions en clair, les formules de la moyenne, de la variance et de l'écart-type expliquées avec un exemple calculé à la main, le passage d'un tableau à une fonction (`float *t`), un point de départ à compléter et un autre exemple à lancer, les pièges. Le TP est évalué : aucun corrigé n'est publié.
- **Écart signalé** : le sujet demande de passer `tab_tc[NOMBRE_RELEVE]` à la fonction ; à l'appel, on écrit seulement `tab_tc`. Le nom du dossier diffère entre la table des matières (08) et les questions (07).
- **Éditeur C++ du site** : il accepte désormais un paramètre écrit `float *t` (même sens que `float t[]`), comme dans les sujets ; les autres usages des pointeurs restent signalés comme non gérés. L'éditeur est aussi disponible sur les pages de TP.

Vérification : les deux programmes de la page donnent la même sortie dans l'éditeur du site et compilés avec clang++ ; l'appel avec crochets est refusé par les deux ; l'exemple à la main (5, 4, 2) est recalculé par programme ; tous les programmes C++ déjà publiés (cours et exercices) donnent exactement les mêmes résultats qu'avant la modification de l'éditeur ; `npm test` réussi ; pas de débordement à 375 px.

## 9 décembre 2026 (après-midi) — Révision temporaire du contrôle de C++ (B. Neou)

Motif : contrôle de C++ du jeudi 10 décembre, annoncé sans plus de précision ; demande de la classe.

- **Accueil** : tuile « Révision du contrôle de C++ » en haut, jusqu'au vendredi 11 décembre à 16 h. La page disparaît ensuite.
- **Page de révision** : tout ce qui a été vu en TP (TP01 à TP06) sur une page : compiler, structure, types, lecture, calculs, conditions, `if` et `switch`, boucles, menu, fonctions, tableaux, températures, tableau des pièges. Résumé d'une page pour la veille.
- **Exercices** (16) : prévoir l'affichage, trouver et corriger des bugs, compléter un programme de TP, écrire un programme entier avec son jeu d'essai. Chaque programme et chaque correction se lancent dans l'éditeur du site.
- **Quiz** (10 questions) et **test blanc** (32 questions, dont 17 à taper) sur tout le programme.
- **À venir** : la carte du contrôle renvoie vers la révision.
- Pages de révision sur plusieurs chapitres : affichées « Révision » et « Chapitres 1–4 » au lieu d'un numéro de chapitre.
- Vérification : les 30 programmes (page, exercices et leurs corrections) lancés dans l'éditeur du site et compilés avec clang++ (macOS), mêmes affichages ; chaque jeu d'essai annoncé recalculé ; les affichages du test blanc vérifiés de la même façon ; `npm test` ; aucun débordement à 320, 375, 820 et 1280 px.

## 9 décembre 2026 — À venir : contrôle de C++ (B. Neou)

Motif : contrôle annoncé en classe.

- **À venir** : contrôle de C++ avec B. Neou le jeudi 10 décembre. Le prof a seulement dit « contrôle sur le C++ » : marqué « À préciser », avec ce qui a été vu en TP (TP01 à TP06) et des liens vers les 4 chapitres et l'entraînement.
- Vérification : compilation, `npm test`, contrôle visible sur l'accueil et sur Mon espace.

## 8 décembre 2026 (soir) — « Vie de classe » devient « Mon espace », page refaite

Motif : demande de la classe.

- **Menu** : « Vie de classe » s'appelle maintenant « Mon espace » (« Espace » dans la barre d'onglets du téléphone), avec une nouvelle icône. L'adresse ne change pas.
- **Se connecter** : bouton en haut au milieu de la page, pas encore actif (« Prochainement disponible »). Il n'y a aucune connexion ni aucun formulaire pour l'instant.
- **Cadran de la journée** (nouveau) : la journée de cours en arc, un segment par cours à la couleur de la matière (annulé en pointillés, cours passés estompés), trait orange « maintenant ». Au centre : l'heure, le cours en cours et sa fin, ou le prochain cours. Survoler ou toucher un segment affiche ce cours. Boutons des jours de la semaine et des semaines voisines : les segments se redessinent en fondu flou.
- **Chiffres du moment** : prochain contrôle ou oral (dans combien de jours), ce qu'il reste à rendre ou à passer d'ici dimanche, heures de cours de la semaine (annulations, remplacements).
- **Relief des semaines** (nouveau) : un calendrier des semaines à venir où chaque jour est plus ou moins foncé selon sa charge (contrôles et oraux comptent plus que les devoirs), avec des points de couleur par type. Toucher un jour affiche son détail en fondu flou ; « Voir dans À venir » ouvre ce jour dans la liste. Flèches du clavier pour se déplacer.
- **La semaine en matières** (nouveau) : une barre des heures de cours par matière ; en changeant de semaine, les morceaux glissent à leur nouvelle taille.
- « À venir » et l'emploi du temps restent sur la page, sous ces blocs. Source et accès en bas de page.
- Vérification : heure simulée (pendant un cours, le soir), changement de jour et de semaine, détail du relief, « Voir dans À venir » (suite dépliée, jour mis en évidence), changement de semaine des matières ; aucun débordement à 320, 375, 820, 1180 et 1280 px ; thèmes clair et sombre.

## 8 décembre 2026 (soir) — Pages Cours, TP et Contrôles refaites

Motif : demande de la classe (une présentation commune, plus claire, pour les trois pages où l'on apprend).

- **Cours, TP, Contrôles et pages des matières** : même présentation partout.
  - En-tête : grand titre, chiffres clés à droite (chapitres, TP, fichiers, contrôles…) et onglets Cours / TP / Contrôles. En changeant de page, la pastille de l'onglet actif glisse vers le nouvel onglet.
  - Une matière par bloc : à gauche sa fiche (prof, nombre, lien vers la page de la matière), qui reste visible en descendant ; à droite une liste numérotée, une ligne par chapitre, TP ou contrôle, avec un résumé, les infos utiles (durée, TP liés, exercices, quiz, date, nombre de fichiers) et les boutons.
  - Survol d'une ligne : fond léger et trait de la couleur de la matière.
- **Cours** : tous les chapitres de toutes les matières sur une seule page, avec recherche et filtres par matière (avec compteurs). Un anneau donne le dernier score au test blanc (sinon au quiz), enregistré sur l'appareil seulement.
- **Filtres** (Cours et TP) : les lignes qui disparaissent ou apparaissent le font en fondu flou, le reste glisse à sa place.
- **Méthodes** (« Comment travailler un chapitre », « Pour bien faire un TP », « Comment ça marche » des contrôles) : en étapes numérotées. Correction : sur la page Cours, le texte de la méthode s'affichait un mot par ligne.
- **Contrôles** : correction de l'icône du drapeau qui passait seule sur une ligne en bas de page.
- Vérification : filtres, recherche, compteurs, ancres (`/tp/#neou`), anneaux de score, passage d'un onglet à l'autre ; aucun débordement à 320, 375, 820, 1180 et 1280 px ; thèmes clair et sombre ; Safari sur iPhone.

## 8 décembre 2026 (soir) — Emploi du temps refait, « Apprendre » devient « Cours »

Motif : demande de la classe.

- **Menu** : la rubrique « Apprendre » s'appelle maintenant « Cours » (menu du haut, barre d'onglets du téléphone, fil d'Ariane, titre de la page). Les adresses ne changent pas.
- **Emploi du temps** (accueil et Vie de classe) : nouvelle présentation.
  - En-tête : le cours en cours (jusqu'à quelle heure, quelle salle) et le cours suivant, mis à jour toutes les 30 s ; dates de la semaine, numéro de semaine et nombre d'heures de cours.
  - Grille : lignes des heures et des demi-heures, colonne du jour en couleur, ligne « maintenant », cours passés estompés, cours en cours entouré.
  - Chaque cours : matière, horaires, salle, prof, demi-groupe. « Remplacement » est signalé ; un cours annulé ou un prof absent apparaît en pointillés et barré.
  - Les contrôles et oraux annoncés dans « À venir » sont marqués sur le cours concerné ; un point rouge le signale aussi sur le jour.
- **Emploi du temps** : changement de semaine en fondu flou, seulement pour les cours qui changent. Les cours identiques d'une semaine à l'autre ne bougent pas.
- **Emploi du temps, téléphone** : un jour à la fois, en liste, avec les pauses entre les cours ; on change de jour en glissant le doigt, et de semaine au bout de la semaine.
- Vérification : Chrome (clair et sombre ; 320, 375, 820, 1180 et 1280 px, aucun débordement ; heure simulée en plein cours pour l'en-tête, la ligne « maintenant » et le cours en cours), animations réduites, navigation entre pages, Safari (iPhone, glisser compris).

## 8 décembre 2026 (soir) — À venir : oraux et culture générale mis à jour, survol plus soigné

Motif : informations données par la classe ; demande de la classe pour l'affichage.

- **À venir** : l'oral d'anglais « Les appareils (devices) » (R. Kyte) passe au prochain cours d'anglais, le jeudi 10 décembre, pour ceux qui ne sont pas encore passés.
- **À venir** : l'exposé sur la transmission de données et le PowerPoint sur le partage de fichiers ne font qu'un. Ils sont fusionnés en un seul oral d'enseignement en anglais (J. Leroy et R. Kyte), avec toutes les consignes, le mardi 15 décembre et le mardi 5 janvier selon l'ordre de passage.
- **À venir** : l'évaluation de culture générale du 5 janvier est a priori un contrôle de connaissances sur tout le chapitre en cours (toujours à confirmer).
- **À venir** : survol plus propre. Tout l'élément s'éclaire (liens compris), un trait de la couleur du type se dessine à gauche, les séparateurs voisins s'effacent et l'étiquette se renforce. Un élément ouvert garde son fond. Les liens deviennent de petites pastilles au survol.
- **À venir** : le bouton « Afficher la suite » est plus visible (pilule contrastée, flèche) et rebondit doucement, comme la flèche de la Bibliothèque. Il s'arrête au survol et quand « Réduire les animations » est activé.
- Vérification : site compilé ; Chrome en clair et en sombre (survol, dépliage, « Afficher la suite », aucun débordement).

## 8 décembre 2026 — Synchro Pronote : évaluation de culture générale, bloc Salamat retiré

Motif : nouveau devoir sur Pronote ; date de fin du bloc Salamat passée.

- **À venir** : ajout de l'évaluation des connaissances en culture générale (A. Inocencio), le mardi 5 janvier 2027. Marquée « À préciser » : Pronote ne dit pas encore sur quoi elle porte.
- **Accueil** : le bloc « Documents de A. Salamat » est supprimé (il était masqué depuis le 8 décembre à 12 h). Les pages des TP1 et TP2 de physique et la correction du TP2 restent en ligne.
- Les autres devoirs Pronote n'ont pas changé (la révision de physique du 15 décembre était déjà reprise par l'évaluation de A. Salamat).
- Vérification : synchro Pronote lancée sur GitHub, site compilé, élément contrôlé sur l'accueil et sur Vie de classe.

## 7 décembre 2026 (nuit) — Accueil : fond en haut qui se fond dans la page, « À venir » refait

Motif : demande de la classe.

- **Accueil** : retour en arrière sur la fenêtre arrondie. Les particules couvrent toute la largeur du haut de la page (date, chiffres, point du jour), puis s'effacent doucement dans un dégradé vers le fond du site (presque noir en sombre, clair en clair). Le reste de la page garde ses cadres sur fond uni.
- **Accueil** : le bloc « Documents de A. Salamat » est temporaire. Il disparaît seul le 8 décembre 2026 à 12 h, même sans mise à jour du site (vérifié au chargement de la page). Les pages des TP1 et TP2 restent en ligne.
- **À venir** (accueil et Vie de classe) : nouvelle présentation, rangée par semaine (« Cette semaine », « Semaine prochaine », puis « Semaine du … ») puis par jour. Chaque jour affiche sa date en grand et son repère (« Aujourd'hui », « Demain », « Dans 3 j ») ; aujourd'hui est marqué d'un trait de couleur. Chaque élément montre une étiquette de couleur avec son icône (Contrôle en rouge, Devoir en bleu, Oral en violet, Rappel en ambre), le titre, la matière et le prof, et les liens vers le cours, le TP ou l'entraînement.
- **À venir** : filtres Tout / Contrôles / Devoirs / Oraux, avec le nombre de chaque ; un filtre sans élément est masqué. Les éléments apparaissent et disparaissent en douceur. Le détail (consignes, fichiers joints) se déplie en douceur au clic. Au-delà de deux semaines, « Afficher la suite » montre le reste.
- Vérification : Chrome (clair et sombre ; 320, 375, 820, 1180 et 1440 px, aucun débordement ; filtres, dépliage et « Afficher la suite » testés), date simulée au 8 décembre 11 h 59 puis 12 h 01 pour le bloc Salamat, et Safari (iPhone).

## 7 décembre 2026 (soir) — Accueil : nouvelle disposition, fond enfermé en haut

Motif : demande de la classe (le fond de particules se voyait trop partout).

- **Accueil** : les particules ne couvrent plus toute la page. Elles coulent seulement dans une fenêtre arrondie en haut, qui contient la date, les chiffres et le point du jour. Tout le reste est sur le fond uni du site.
- **Accueil** : chaque bloc retrouve son cadre : documents de A. Salamat, Réviser (trois chiffres séparés par un trait), Derniers ajouts et Les profs. À venir et Emploi du temps gardent leurs cartes.
- **Accueil** : les particules s'arrêtent quand la fenêtre du haut n'est plus à l'écran (aucun calcul en bas de page).
- Vérification : Chrome (clair et sombre ; 320, 375, 820, 1180 et 1440 px, aucun débordement) et Safari (iPhone).

## 7 décembre 2026 (soir) — Accueil : fond plus calme, contenu plus lisible

Motif : demande de la classe.

- **Accueil** : les particules du fond bougent environ 2,5 fois plus lentement, et le fond change de forme plus doucement.
- **Accueil** : le contenu est maintenant posé sur un fond presque plein. Les particules ne passent plus derrière le texte ; elles restent visibles sur les côtés et entre les sections. Le bloc du point du jour et le message de bienvenue sont aussi presque pleins.
- Vérification : Chrome (clair et sombre, 375 et 1440 px, aucun débordement) et Safari (iPhone).

## 7 décembre 2026 (soir) — Accueil refait, icônes dans le menu

Motif : demande de la classe.

- **Menu du haut** : chaque rubrique a son icône (Accueil, Apprendre, TP, Contrôles, Bibliothèque, Vie de classe, Aide), les mêmes que dans la barre d'onglets du téléphone, qui est mise à jour. Sur tablette, faute de place, seules les icônes sont affichées (le nom apparaît au survol), sauf pour la rubrique où l'on se trouve.
- **Accueil** : présentation plus simple, dans le style de la Bibliothèque. Grande date en haut, le point du jour dans un bloc en verre, puis une section par sujet séparée par un trait fin : documents de A. Salamat (texte à gauche, fichiers en liste à droite), À venir, Emploi du temps, Réviser (trois grands chiffres), Derniers ajouts et Les profs (listes sans cadre). Rien n'est retiré.
- **Accueil** : le motif de fond coloré est remplacé par de fines particules qui coulent doucement, en gris sur le fond clair et en blanc sur le fond sombre. Effet allégé (nombre de particules selon la taille de l'écran, arrêt quand l'onglet est caché) ; image fixe si « Réduire les animations » est activé.
- Vérification : Chrome (clair et sombre ; 320, 375, 820, 1020, 1180 et 1440 px, aucun débordement sur le côté) et Safari (iPhone) ; coût mesuré : environ 5 % du processeur pour les particules, aucune saccade.

## 7 décembre 2026 (soir) — Bibliothèque : filtres animés, page plus légère

Motif : demande de la classe.

- **Bibliothèque** : en choisissant un filtre (Tout, Cours, TP, Contrôles, un prof) ou en tapant une recherche, les dossiers et fichiers qui ne correspondent plus se replient en douceur au lieu de disparaître d'un coup, et ceux qui reviennent se déplient ; le reste de la liste glisse à sa nouvelle place. Changement immédiat si « Réduire les animations » est activé sur l'appareil.
- **Bibliothèque** : page plus légère. Les petites icônes de la liste sont dessinées par la feuille de style au lieu d'être répétées près de 400 fois dans la page (page 315 Ko → 202 Ko, un quart d'éléments en moins). L'onde de l'ouverture est calculée en moins de pixels sur les grands écrans, puis remplacée par une simple image une fois finie (la carte graphique est libérée). Moins de calculs pendant le défilement et le redimensionnement.
- Vérification : Chrome (clair et sombre, 375 et 1440 px) et Safari (iPhone) ; filtres enchaînés rapidement, recherche, aucun résultat puis retour, lien avec filtres dans l'adresse ; défilement sans saccade mesuré.

## 7 décembre 2026 (soir) — Bibliothèque : l'en-tête laisse la place à la recherche

Motif : demande de la classe.

- **Bibliothèque** (ordinateur et tablette) : quand on arrive à la barre de recherche, l'en-tête du site monte et disparaît ; la barre de recherche prend sa place tout en haut, avec plus de place pour les documents. Il revient dès qu'on remonte au-dessus de la barre. Sur téléphone, rien ne change (la barre n'y reste pas en haut).
- Vérification : Chrome et Safari (vue ordinateur) en descendant et en remontant, clic dans l'index des profs, passage à une autre page (l'en-tête y est bien affiché) ; 375, 820 et 1180 px.

## 7 décembre 2026 (soir) — Bibliothèque : accès direct à un prof

Motif : demande de la classe.

- **Bibliothèque** : sur ordinateur, une colonne « Profs » à droite reste visible pendant qu'on descend ; un clic amène directement au prof choisi, et le prof qu'on est en train de parcourir y est marqué (trait de la couleur de sa matière). Elle suit les filtres (un prof sans résultat disparaît de la liste). Sur tablette et téléphone, le choix du prof dans la barre de recherche fait la même chose.
- **Bibliothèque** : « Contrôle 4 » ne touche plus le titre du contrôle ; noms des profs un peu plus petits pour tenir sur une ligne.
- Vérification : clic vers chaque prof, prof marqué en descendant, filtres ; Safari (iPhone, version ordinateur) et Chrome ; 375, 820, 1024 et 1180 px, thème clair et sombre.

## 7 décembre 2026 (soir) — Bibliothèque : l'en-tête reste en haut

Motif : signalé par la classe (sur la Bibliothèque, l'en-tête partait vers le haut en descendant et ne revenait qu'en remontant).

- **Bibliothèque** : un réglage de l'ouverture noire (couper ce qui dépasse sur les côtés de la page) empêchait l'en-tête de rester en haut dans Safari. Il est retiré : l'ouverture prend maintenant exactement la largeur de la fenêtre, sans rien faire dépasser.
- Vérification : en-tête mesuré en haut de l'écran pendant toute la descente ; aucun débordement sur le côté (320, 375, 820 et 1180 px, avec et sans barre de défilement visible).

## 7 décembre 2026 (soir) — Bibliothèque : contenu refait

Motif : demande de la classe (même style que l'ouverture, plus simple et plus rapide à lire).

- **Bibliothèque** : une seule barre de recherche en verre, qui reste en haut quand on descend : recherche, type (Tout, Cours, TP, Contrôles) et choix du prof.
- Un rang par prof : son nom en serif à gauche (il reste visible pendant qu'on parcourt ses documents), ses cours, TP et contrôles à droite, une ligne par chapitre ou TP avec le nombre de fichiers. On déplie une ligne pour voir et télécharger les fichiers.
- Chaque fichier garde son origine, plus discrète (point de couleur : original du prof, version du site, copie modifiée) et sa taille ; liens « Ouvrir la page du TP / le cours » et zip en dessous.
- Retirés car superflus : compteurs en haut, puces de profs, légende, résumé de chaque ligne. Les anciens liens (`?prof=`, `?type=`, `#leroy`, lien direct vers une fiche) marchent toujours.
- Vérification : recherche, filtres et adresses testés ; thème clair et sombre ; 375, 820 et 1180 px sans débordement ; aucune erreur.

## 7 décembre 2026 (soir) — Bulle de l'en-tête corrigée, titre de la Bibliothèque

Motif : signalé par la classe (la bulle de l'en-tête tremblait sans arrêt) et demande de la classe.

- **En-tête** : pendant l'effet « jelly », la bulle se décalait sur le côté puis revenait (jusqu'à 15 px), parce que l'étirement se faisait autour du mauvais point. Corrigé : la bulle s'étire autour de son propre centre et va droit à sa place.
- **En-tête** : effet « jelly » calmé (étirement deux fois plus faible au survol), sans à-coup quand on passe vite d'un lien à l'autre ; le glissement d'une page à l'autre n'est plus coupé au chargement.
- **Bibliothèque** : titre en police serif (Source Serif 4, licence libre OFL, chargée seulement sur cette page) et phrase réécrite : « Cours, TP et sujets de contrôle de chaque professeur, à consulter et à télécharger. »
- Vérification : position de la bulle mesurée image par image (survol, balayage rapide de tous les liens, changement de page) ; titre contrôlé à 375 et 1180 px.

## 7 décembre 2026 (soir) — Ouverture animée de la Bibliothèque

Motif : demande de la classe.

- **Bibliothèque** : la page s'ouvre sur un plein écran noir où une onde d'anneaux de lumière part du centre, avec le titre « Bibliothèque » et une phrase qui dit ce qu'on y trouve. On descend pour arriver aux documents. L'onde n'est jouée qu'une seule fois par visite de la page, puis l'animation s'arrête.
- Animation d'après le composant « Shader Animation » de 21st.dev, réécrite en WebGL simple (même rendu, sans ajouter la bibliothèque Three.js au site).
- Si on reste plus de 5 secondes sans bouger en haut de la page, une flèche qui rebondit en s'étirant (effet « jelly ») apparaît en bas ; elle descend jusqu'aux documents.
- L'en-tête passe en verre sombre tant qu'il est au-dessus de la partie noire, même en thème clair.
- « Réduire les animations » : une image fixe, sans onde ni rebond.
- Vérification : compilation ; onde contrôlée image par image et arrêt vérifié ; flèche après 5 s, clic et toucher sur téléphone ; thème clair et sombre ; 375 et 1180 px ; aller-retour vers une autre page sans erreur.

## 7 décembre 2026 (soir) — Fin des révisions de contrôle, lueur sur l'accueil

Motif : demande de la classe ; les contrôles du 7 décembre sont passés.

- **Révisions retirées** : la page de révision du contrôle de maths (nombres complexes) et ses liens sur l'accueil et dans l'agenda sont supprimés. Rien n'est perdu : le chapitre complet « Nombres complexes » (cours, exercices, quiz, fiche du prof) reste en place.
- **Physique (E. De Cecco)** : la révision « signaux alternatifs » était la seule page de ce chapitre ; elle devient un chapitre normal, « Les signaux alternatifs » (chapitre 3), visible dans Cours et dans Apprendre › Physique, avec ses exercices, son quiz, son test blanc, la fiche, le cours en PDF et les photos des notes prises en classe. PDF du cours et de la fiche refaits avec le nouveau titre. Le contrôle possible du 14 décembre renvoie vers ce chapitre.
- Les anciennes adresses des pages de révision renvoient vers les chapitres.
- **Accueil** : une lumière blanche douce fait le tour du bloc « Aujourd'hui / Prochain oral / D'ici 7 jours », en boucle (9 s), à vitesse constante : elle s'allume et s'éteint progressivement de chaque côté et passe les coins sans à-coup (coupée avec « Réduire les animations »). Première version orange remplacée le même soir, jugée trop lumineuse. En thème clair, la lumière est foncée (encre) pour ressortir sur le bloc blanc.
- **En-tête** : effet « jelly » de la bulle un peu plus marqué.
- Vérification : compilation et `npm test` ; anciennes adresses redirigées ; chapitre, entraînement et PDF relus ; lueur contrôlée image par image en thème clair et sombre, à 375 et 1180 px.

## 7 décembre 2026 — En-tête en verre avec bulle

Motif : demande de la classe (barre du haut façon iOS).

- **En-tête** : la barre du haut devient une pilule de verre translucide (flou de l'arrière-plan, reflet clair sur le bord, ombre douce), détachée du haut de l'écran ; elle se resserre et devient un peu plus opaque dès qu'on fait défiler la page.
- **Bulle** : une bulle de verre se pose sous la rubrique ouverte, suit la souris ou la touche Tab, et glisse d'une rubrique à l'autre en changeant de page. Même chose pour la barre d'onglets du téléphone.
- **Correction** : le flou des barres collantes (filtres des listes, bascule Résumé / Complet, boutons du quiz sur téléphone) ne s'appliquait pas dans Chrome ; il s'applique maintenant partout.
- **Mode clair** : bulle blanche en relief (bord net, ombre douce) au lieu d'un gris pâle peu visible. **Effet « jelly »** léger : la bulle s'étire dans le sens du mouvement puis rebondit un peu avant de se poser, et s'écrase légèrement à l'appui (coupé avec « Réduire les animations »).
- Sans flou possible, avec « Réduire la transparence » ou en contraste élevé : fond plein, sans bulle animée.
- Vérification : compilation ; rendu contrôlé à 320, 375, 761, 820, 1020 et 1180 px, en thème clair et sombre ; bulle alignée sur la rubrique active (mesure à l'écran), survol, clavier, changement de page et retour arrière sans erreur.

## 7 décembre 2026 — Correction du TP2 de physique (A. Salamat) et documents sur l'accueil

Motif : demande de la classe.

- **Correction du TP2 « Dipôles RC en régime sinusoïdal »**, en bas de la page du TP2 et en PDF (6 pages) : valeurs attendues des deux tableaux (amplitude de sortie, rapport, décibels, déphasage en radians et en degrés, décalage à lire à l'oscilloscope), calcul de τ et de ω₀, diagrammes de Bode (gain et phase) des deux montages sur une grille logarithmique en rad/s, réglages du classeur Bode.xls et conclusions (passe-bas à 1000 rad/s, passe-haut à environ 2128 rad/s). Correction écrite par le site, pas un corrigé du prof.
- Les valeurs sont théoriques (pas de mesure en salle) : la liste « Ce qui n'est pas sûr » précise les hypothèses (amplitude de 5 V crête, résistance interne du GBF, petites tensions difficiles à lire, affichage de Bode.xls non vérifié dans Excel).
- **Accueil** : nouveau bloc « Télécharger les documents de A. Salamat » (sujets des TP1 et TP2, papier semi-logarithmique, classeur Bode.xls, correction en PDF, zip de chaque TP) avec un bouton « C'est parti ! » vers la correction du TP2 (bouton de chandrasek_6406 sur uiverse.io, licence MIT).
- **Accueil** : motif de vagues en fond, seulement en haut de la page, qui se fond progressivement dans le fond du site (motif de marcelodolza sur uiverse.io, licence MIT). Titre et chiffres du haut gardés lisibles par un léger halo.
- **Agenda** : contrôle possible de physique (E. De Cecco) le lundi 14 décembre, peut-être sur tout le chapitre 3, à confirmer ; s'entraîner avec la fiche d'exercices faite en classe.
- Vérification : toutes les valeurs calculées par programme (Python) avec les formules H(p) du sujet ; diagrammes et PDF relus ; compilation complète ; accueil et page du TP2 contrôlés à 375 px et sur ordinateur.

## 6 décembre 2026 — Rendu des TP2 et TP3 de C++ (A. Salamat)

Motif : information donnée par la classe.

- **Agenda** : les TP2 et TP3 de C++ sont à rendre au plus tard le **mercredi 9 décembre** (au lieu de « dans la semaine du 7 décembre », affiché au lundi 7).
- Pages des TP2 et TP3 de A. Salamat : la date de rendu indiquée passe au 9 décembre.
- Vérification : compilation complète, agenda de l'accueil contrôlé.

## 6 décembre 2026 — Corrigé du devoir maison de maths (nombres complexes)

Motif : demande de la classe.

- **Fiche d'exercices de M. El Handouz, exercices 2 et 3** : les questions du devoir maison (exercice 2, questions 4, 5 et 6 ; exercice 3, questions 3, 5 et 6) ne sont plus masquées. Les résultats sont dans les tableaux, avec le calcul détaillé de chaque question, sur la page Exercices du chapitre et sur celle de la révision du contrôle.
- **Exercice 4 (puissances de i)** : la deuxième méthode de la question e (somme géométrique), retirée parce qu'elle donnait la réponse d'une question du devoir maison, est remise.
- Ce sont des résultats proposés par le site, pas un corrigé du prof.
- Vérification : chaque résultat recalculé par programme (Python) ; compilation complète.

## 6 décembre 2026 — Révision du contrôle de physique (signaux alternatifs), page temporaire

Motif : demande de la classe, pour le contrôle de physique du lundi 7 décembre (E. De Cecco, début du chapitre 3). Page exceptionnelle, en ligne jusqu'au lundi 7 décembre à 23 h, sur le modèle de celle de maths.

- **Nouvelle page « Révision du contrôle de physique : les signaux alternatifs »**, en haut de l'accueil : seulement ce qui a été fait en classe (signal continu ou alternatif, signal sinusoïdal, période, fréquence et pulsation, signal rectangulaire, composante continue, représentations temporelle et fréquentielle, synthèse). Cours avec courbes réglables et oscilloscope simulé, fiche de révision, 10 exercices corrigés (les exemples du cours, des exercices du site et un exercice type contrôle), quiz de 10 questions et test blanc de 15 questions.
- Écrite d'après les notes prises en classe. Aucun document du prof n'était disponible.
- **Téléchargements** (demande de la classe) : les photos des 5 pages de notes prises en classe, en un PDF (recadrées, métadonnées des photos retirées), le cours refait et la fiche de révision en PDF. Dans les PDF, la figure « Additionner des sinus » montre la somme des trois sinus, et le bandeau « Page temporaire » n'apparaît pas.
- **Nouvelle figure** : représentation fréquentielle (un bâton par sinus).
- **E. De Cecco en physique** : clé à part (`de-cecco-physique`), comme A. Salamat pour le C++, pour ne pas mélanger avec ses cours de web. Sa carte apparaît dans « Les profs ».
- **Agenda** : le contrôle du 7 décembre indique la partie au programme et renvoie vers la révision et son entraînement.
- La révision de maths s'appelle maintenant « Révision du contrôle de maths : nombres complexes », pour la distinguer.
- Pages temporaires : le bandeau « Page temporaire » (et sa disparition à l'heure dite) marche aussi quand le chapitre complet n'existe pas encore sur le site.
- Vérification : toutes les valeurs recalculées par programme (Python) ; réponses à taper du test blanc contrôlées avec le correcteur du site ; compilation complète.

## 4 décembre 2026 — Révision du contrôle de maths (nombres complexes), page temporaire

Motif : demande de la classe, pour le contrôle du lundi 7 décembre (M. El Handouz). Page exceptionnelle, en ligne jusqu'au lundi 7 décembre à 23 h.

- **Nouvelle page « Révision du contrôle : nombres complexes »**, en haut de l'accueil : seulement ce qui a été fait en classe (forme algébrique, plan complexe, somme, différence, produit, conjugué et ses propriétés, inverse et quotient, module et distance ; pas l'argument). Cours, fiche de révision, 14 exercices corrigés (les exercices faits en classe, ceux de la fiche du prof au programme, des exercices du site et un exercice type contrôle), quiz de 10 questions et test blanc de 15 questions.
- Écrite d'après le polycopié du prof (pages 1 et 2) et les notes prises en classe ; les photos ne sont pas publiées. Écart signalé : dans l'exemple de soustraction du polycopié, la ligne commence par « z₁ + z₂ » au lieu de « z₁ − z₂ » (le résultat 1 + 7i est juste).
- **Agenda** : le contrôle du 7 décembre n'est plus « à préciser » ; il indique la partie au programme et renvoie vers la révision, son entraînement et le chapitre complet.
- **Pages temporaires** (nouveau) : un chapitre peut être publié jusqu'à une date donnée, hors des listes du site ; passé l'heure, la page et la tuile de l'accueil disparaissent.
- Vérification : tous les résultats recalculés par programme avec des fractions exactes (exemples du polycopié, exercices faits en classe, exercices et questions du site) ; réponses à taper du test blanc contrôlées avec le correcteur du site ; compilation complète.

## 4 décembre 2026 — Exercices corrigés de Linux et du web

Motif : fusion avec le site d'un autre élève de la classe (avec son accord). Ses exercices, questions et pièges ont été réécrits, rangés dans nos chapitres et revérifiés un par un ; ses erreurs ne sont pas reprises.

- **Linux (J. Leroy), nouvel onglet « Exercices »** dans les chapitres 1 à 7 : 35 exercices corrigés (chemins, ls, cp et mv, droits, umask, droits spéciaux, X majuscule, motifs et protections, interne ou externe, PATH, utilisateurs, redirections et tubes, cigale.txt). Chaque réponse a été exécutée sous bash ; ce qui dépend de Debian (outils GNU, comptes) est raisonné d'après Debian 13 et indiqué.
- **Web (E. De Cecco), nouvel onglet « Exercices »** dans les 6 chapitres : 23 exercices corrigés (HTML, chemins, CSS, JavaScript, regex, AJAX, PHP et sécurité). Exécutés avec Node, PHP 8.6 et Chrome. Aucun ne corrige un fichier du TP6 à rendre ; les sessions sont marquées « hors cours ».
- **Quiz** : 39 questions Linux (dont 11 sur la machine virtuelle et Debian du TP1, d'après le sujet du prof) et 8 questions web (codes HTTP, 404 et `onerror`, `isset`, antislash, cookies, chemins).
- **Cours** : pièges ajoutés en « Vérifie » dans les chapitres 1 à 4 de Linux et 1, 2, 5 et 6 du web. Chapitre 05 du web : étapes de `readyState` et codes HTTP. Chapitre 06 : échappements par l'antislash, `isset` et `??`, code 302 de `header`, cookies et déconnexion complète (hors cours).
- **Mémo des commandes Linux** (PDF, 2 pages, version du site limitée au programme des chapitres 1 à 9), dans les fiches de J. Leroy et la Bibliothèque.
- Erreurs de l'autre site corrigées au passage : échange des sorties (`3>&1 1>&2 2>&3`, et non `2>&3 1>&2 3>&1` qui échoue), `chmod o+x` sur 700 donne 701, `cigale.txt` fait 617 octets, `"M\'sieur"` affiche l'antislash, regex qui ne reconnaissait pas « motts », code 302 (et non 301) pour `header('Location: …')`.
- Vérification : `npm test` (toutes les réponses attendues des quiz acceptées), compilation complète, onglets Exercices contrôlés dans le navigateur.

## 4 décembre 2026 — TP8 de programmation web (PHP et MySQL)

Motif : sujet du TP8 distribué par E. De Cecco.

- **Nouveau TP8 « PHP et MySQL : initiation SQL »** : sujet original (PDF, 5 p.), dossier `www` de départ (avec les pointillés à compléter, scripts SQL compris) et zip complet, copiés à l'identique depuis le dossier distribué. Page de résumé : ce qu'il faut faire, les deux tables de la base, PDO et `try` / `catch`.
- **Écarts du sujet signalés** (l'original n'est pas modifié) : `SELEC` pour `SELECT`, option `-U` au lieu de `-u` pour `mysql`, commande `sudo -i -u root -p` qui ne marche pas telle quelle, « serveur PG » et « nom_table » pour une base MySQL, ligne 27 au lieu de 7 dans l'explication du `try` / `catch`.
- **Pièges des fichiers de départ et sécurité** : parenthèse en trop dans `login.php`, virgules manquantes dans `insertion_users.sql`, `valider()` qui ne vérifie rien ; injection SQL et requêtes préparées, mots de passe en clair, `exit` manquant après la redirection, scripts SQL téléchargeables dans `www`. Pas de corrigé publié.
- **Corrigé du TP8** (TP non noté) : `creation_db.sql`, `insertion_users.sql`, `login.php` et `creation_compte.php` complétés et commentés, dans un dossier `corrige/` à part ; sur la page, un bloc « Corrigé » replié par question, avec ce que fait chaque fichier et les pièges.
- Vérification : corrigé exécuté avec PHP 8.6 et MariaDB 13.1 sur le site du TP (connexion des 3 comptes, mauvais mot de passe, login inconnu, création de compte, login déjà pris, longueur incorrecte, injection SQL refusée). Le test a révélé un piège ajouté au corrigé : un utilisateur anonyme de MariaDB fait refuser `eleve` (`DROP USER IF EXISTS ''@'localhost'`). Écarts du sujet et failles de la page testés aussi. `load_db.py` relancé : il redonne exactement `releves.sql`.
- **Bibliothèque** : faute corrigée dans le résumé des fiches (« originalaux » → « originaux »).

## 4 décembre 2026 — Bibliothèque refaite, rangée par prof

Motif : demande de la classe (une bibliothèque plus simple : par prof, avec les cours et les TP entiers, une recherche et peu de filtres).

- **Rangement par prof** : chaque prof a sa section, avec ses cours, ses TP, ses contrôles et ses fiches générales. Une ligne = un chapitre, un TP ou un contrôle entier ; on la déplie pour voir et télécharger tous ses fichiers (originaux du prof d'abord, puis versions du site, corrigés en dernier), le zip complet du TP et le lien vers sa page. Remplace la liste de 230 fichiers en vrac.
- **Une recherche et deux filtres** : type (cours, TP, contrôles) et prof. Les cinq menus déroulants (matière, type, statut, prof, format) sont retirés. Une recherche sur un nom de fichier (ex. « sorties.cxx ») ouvre la bonne fiche et ne garde que les fichiers qui correspondent. Lien direct vers une fiche : `/bibliotheque/#leroy-tp4-entrees-sorties`. Les anciennes adresses (`?rubrique=controle`) marchent toujours.
- **Audit** : les 230 fichiers de l'inventaire sont tous présents (comparaison des liens de la page et du CSV), aucun fichier cité n'est manquant. Un sujet de TP cité par un chapitre est rangé dans le TP (plus de doublons d'un chapitre à l'autre). Correction : type de fichier précisé pour les 2 PDF du chapitre 7 de Linux, qui n'en avaient pas (les zips des TP sont reconnus automatiquement).
- Vérifié dans le navigateur à 320, 375, 820 et 1180 px (pas de débordement), filtres, recherche, lien direct et liens depuis les pages des matières.

## 4 décembre 2026 — Contrôles corrigés et Bibliothèque

Motif : demande de la classe (une rubrique pour se corriger sur les contrôles, une bibliothèque de tous les documents).

- **Nouvelle rubrique « Contrôles »** : les contrôles déjà rendus, avec le sujet retranscrit (questions seules : jamais la copie, les réponses ou la note d'un élève) et une correction question par question. On écrit sa réponse, on ouvre la correction, on se note (juste, en partie, fausse) : le score suit le barème du sujet. Chrono à la durée du contrôle, terminaux pour vérifier, PDF du sujet (avec la place pour répondre) et du corrigé. Tout reste sur l'appareil.
- **Contrôle 4 de Linux (J. Leroy)** : redirections, tubes, `wc`, `cut`, `head` et `tail`, sur 20 points. Chaque réponse a été exécutée avec bash et avec le terminal du site (mêmes résultats). Le contrôle est relié au chapitre 7 et au TP4, et le chapitre 7 renvoie vers lui.
- **« Documents » devient « Bibliothèque »** : tous les fichiers téléchargeables, avec un filtre par rubrique (cours, TP, contrôle, ressource du prof) en plus des filtres existants. L'ancienne adresse `/documents/` redirige.
- **Menu** : Contrôles et Bibliothèque ajoutés (6 onglets en bas de l'écran sur téléphone, vérifiés à 320 px). Contrôles aussi dans la recherche, sur les pages des matières et dans l'Aide.
- **Correction** : le lien « Aller au contenu » apparaissait en bouton noir dans les PDF générés par le site depuis la refonte ; il est masqué à l'impression et les 56 PDF concernés ont été régénérés.

## 3 décembre 2026 — Refonte (version 2)

Motif : audit du site et cahier des charges de la refonte. Rien n'a été supprimé sans être conservé ailleurs ; les originaux des profs ne sont jamais modifiés.

### Navigation

- **Menu** : Accueil, Apprendre (par matière), TP, Documents, Vie de classe, Aide. Lien « Aller au contenu » pour le clavier, recherche dans l'en-tête. Vérifié dans le navigateur à 375, 820 et 1280 px.
- **Apprendre** : une page par matière (Maths, Physique, C++, Linux, Web, Anglais, CGE) avec ses chapitres, ses TP et ses documents originaux. Quand deux profs enseignent la même matière (C++), chacun garde sa série. Les matières sans document l'indiquent au lieu d'afficher une page vide.
- **Recherche globale** : cours, TP, quiz et documents ; « tp4 » trouve le TP 4, « cpp » les fichiers C++. Chaque résultat dit s'il s'agit d'un cours, d'un TP, d'un quiz, d'un document original, d'un corrigé ou d'un document du site.
- **Vie de classe** : emploi du temps et « À venir » regroupés avec leur origine (Pronote, ajouts à la main) et la date de la dernière synchro. Ils restent aussi sur l'accueil.

### Documents

- **Bibliothèque « Documents »** : tous les fichiers en un seul endroit, avec filtres (matière, type, statut, prof, format, mot-clé) et un statut visible : *Original du prof*, *Version du site*, *Copie modifiée*, *Lot mixte* (zip d'un TP). Un fichier publié deux fois n'a qu'une fiche.
- **Pages de TP** : d'abord le sujet original et les fichiers de départ, puis la préparation, l'aide du site, le corrigé proposé (« ce n'est pas un corrigé officiel ») et les compléments. Bloc « Statut » : sources, vérifications faites, points à vérifier.
- **Écarts avec les originaux** : quand le site corrige ou nuance un document du prof, un encadré « Écart avec le document original » l'explique ; l'original reste intact.

### Quiz et entraînement

- **Nouveau correcteur des réponses tapées**, propre à chaque langage (bash, C++, JavaScript, PHP, CSS, HTML, regex). Il accepte les écritures équivalentes (espaces, guillemets équivalents, ordre des attributs HTML, options d'une commande) et refuse celles qui changent le sens (`echo '$PATH'` n'est pas `echo "$PATH"`, `ls >fichier` n'est pas `ls > fichier 2>&1`). 14 suites de tests automatiques, dont tous les cas cités par l'audit.
- **Réponses justes refusées** (signalées par l'audit) : en-tête PHP avec `exit`, `cut` avec ses options dans un autre ordre, `textContent`, fonctions fléchées, `umask 77`, `#define` et `constexpr`, options de `g++`.
- **Question du diaporama** (Web, chapitre 3) : refaite ; plusieurs ordres de lignes donnent un code qui marche, ils sont tous acceptés. Chaque mauvais choix a son explication (testée en exécutant le code).
- **Indices** sur les questions difficiles, **explication par réponse fausse**, lien « Revoir dans le cours », bouton « Ma réponse est aussi juste » qui prépare un signalement.
- **Révisions espacées** : les questions ratées reviennent le lendemain, puis à 3, 7, 14 et 30 jours si elles sont réussies. Carte « À revoir aujourd'hui » ; intervalles réglables dans « S'entraîner ». Tout reste sur l'appareil.

### Contenus relus et corrigés

- **Maths — nombres complexes** : résultats des 31 exercices de la fiche du prof, calculés et vérifiés par logiciel (461 contrôles, 0 erreur). Les questions du devoir maison à rendre le 7 décembre ne sont pas corrigées (« résultat non publié »). Erreur d'impression dans la fiche (ex. 14 q. 4, `i` manquant) signalée en encadré.
- **Maths — fonctions** : deux corrections que le site faisait sans le dire sont maintenant signalées (ex. 3 cas 15 à 17, ex. 10).
- **Maths** : une égalité d'un exercice du site qui donnait la réponse à une question du devoir maison est retirée jusqu'au 8 décembre.
- **Physique — TP1 et TP2** : encadrés « Ordres de grandeur attendus » sur le TP1 ; erreurs des sujets signalées en « Écart » (la masse est portée par la tresse, pas par le fil intérieur ; λ employé pour la période…). TP2 : la consigne « tout refaire en échangeant R et C » était fausse (le sujet change aussi les valeurs et le montage), réécrite. Le compte rendu du TP2 étant noté, les fréquences de coupure ne sont plus données sur la page ni dans les exercices (exercice 9 du chapitre 2 refait avec d'autres composants). Vérifié par calcul (Python) et relecture des sujets.
- **Physique — cours et exercices** : notation ωc partout (le sujet du TP2 écrit ω₀, c'est la même grandeur) ; exemples du chapitre 2 refaits avec le montage du TP1 ; 17 exercices corrigés nouveaux (8 sur l'oscilloscope, 9 sur les filtres RC), 3 guidés par chapitre. Calculs vérifiés en Python ; le classeur `Bode.xls` du TP2 a été recalculé indépendamment (écart maximal 9·10⁻¹⁴), il n'est pas modifié.
- **Web** : fiche de révision JS et PHP refaite (traces d'une conversation, erreurs de code) ; `require` s'exécute quand la ligne est atteinte (et non « avant l'exécution du PHP ») ; encadré var / let / const et `==` / `===` ; partie sécurité réécrite (« Ce que ce code ne protège pas ») ; écarts avec les sujets signalés (`target="_blank"`, positions CSS) ; couleurs hexadécimales à 3, 4, 6 ou 8 chiffres. Exemples JS exécutés avec Node.
- **Web — adresse interne** : l'adresse IP du lycée est remplacée par une adresse réservée aux exemples (`192.0.2.10`) dans les fichiers publiés du TP5 ; les originaux sont conservés hors du site, la page dit de mettre l'adresse donnée en classe.
- **Linux** : `umask` expliqué de la même façon partout (la valeur par défaut dépend de la configuration : tape `umask` sur ta VM) ; trois erreurs du diaporama du chapitre 3 signalées en « Écart » (l'original n'est pas modifié) ; fic5 en `-w-` au TP3 : illisible mais pas protégé ; numéros de ligne du TP5 ; renvoi de chapitre corrigé ; section « Préparer la VM » au TP1. Scripts lancés en root (`tp3_vm.sh`, `setup-lycee.sh`) : vérifications, confirmation et sauvegardes avant toute modification. Documents refaits rangés dans le dossier de leur TP ; nom de compte générique `eleve`. Testé sous macOS (bash), pas sur la VM Debian du lycée.
- **C++ (deux groupes)** : nouvelle partie « Quand l'utilisateur tape n'importe quoi » au chapitre 3 (`cin` en échec, `clear`, `ignore`), avec quiz ; « impair » s'écrit `n % 2 != 0` (`n % 2 == 1` est faux pour un négatif) ; corrigés du TP5 de B. Neou qui bouclaient sans fin sur une lettre, refaits. Les sujets des TP de A. Salamat indiquent que les TP sont évalués : ses pages ne renvoient vers aucun corrigé. Programmes compilés et testés avec clang++ (macOS), pas avec g++ sous Linux.
- **PDF « version du site »** : 54 PDF régénérés depuis les pages corrigées (maths, physique, web, Linux, C++).
- **Liens vers une partie du cours** : un lien interne vers une partie (`#…`) ouvre aussi le cours complet sans recharger la page.

### Aide

- **Signaler une erreur** : formulaire sans compte (page, type de problème, description facultative) ; le message est préparé pour être copié, ou envoyé en ticket GitHub si on le souhaite. Aucune donnée personnelle demandée.
- **Aide** : statuts des documents, données enregistrées sur l'appareil (avec un bouton pour les effacer), cet historique.

## 2 et 3 décembre 2026 — avant la refonte

- Cours et TP de Linux (LEROY), C++ (NEOU, SALAMAT), maths, physique, web ; accueil avec point du jour et agenda ; sécurité (politique de contenu, droits minimaux des automatisations). Détail dans l'historique Git du dépôt.
