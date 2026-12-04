# Audit du site bts-ciel-cours.pages.dev (avant fusion)

Audit du 4 décembre 2026, en lecture seule : rien n'a été repris sur notre site. Contenu extrait de la page (une seule page HTML
de 746 Ko, données en JavaScript), comparé à nos pages et aux documents originaux des profs (`public/fichiers/`). Les erreurs
listées ont été vérifiées en exécutant les commandes (bash, PHP 8.6, Node) ou en refaisant les calculs.

## 1. Vue d'ensemble

| Matière | Son site | Notre site |
|---|---|---|
| Linux (Leroy) | 12 chapitres, 12 TP corrigés question par question (310 questions), 237 QCM, 34 exercices, 43 pièges, 1 DS blanc, le DS réel (page 1), mémo, terminal | 9 chapitres (dont 2 sur les scripts), 5 TP avec originaux et PDF corrigés, 231 questions (59 à taper), contrôle 4 complet (pages 1 et 2) |
| Web (De Cecco) | 13 chapitres, 7 TP corrigés (dont TP5 initiation PHP et TP7 sessions), 208 QCM, 22 exercices, 40 pièges, 1 DS blanc, mémo | 6 chapitres, TP1 à TP4, TP6, TP8 (corrigé testé), mini-projet barrière, 149 questions (33 à taper), aucun exercice |
| Physique | 7 chapitres de régime continu (d'après un TD), 46 QCM, 9 exercices, 1 DS blanc | 2 chapitres (oscilloscope, filtres RC / Bode) d'après les TP1 et TP2 |
| C++, maths, anglais, CGE | « Bientôt » | C++ (Neou, Salamat), maths (2 chapitres + exercices) |

**Différence de fond.** Notre site part des documents des profs (originaux publiés, écarts signalés, sources et vérifications
indiquées). Le sien est une synthèse rédigée d'un coup, sans les documents originaux, avec du contenu hors cours (commandes,
chapitres, DS blancs inventés) mélangé au contenu du cours sans le dire.

## 2. Erreurs vérifiées dans son contenu (à ne pas reprendre)

Linux
- Échanger stdout et stderr avec `2>&3 1>&2 3>&1` (chapitre 11, QCM 203) : bash répond « 3: Bad file descriptor ». La bonne forme est `3>&1 1>&2 2>&3`.
- TP3a V, fic5 : le sujet montre `-rwxrw--w-`, il écrit `-rwxrw----`. fic6 : il dit « cp échoue », or `cp -f` supprime et recrée le fichier (testé).
- TP2b Q29-Q30 : `chmod o+x` sur un dossier en 700 donne 701, pas 711 ; la conclusion de Q30 est fausse avec ses propres commandes.
- TP4c Q8 : `cigale.txt` du prof fait 617 octets (fins de ligne CRLF), pas 596.
- Approximations : `chmod -R u-x,g-x,u+X,g+X` sans la condition sur « autres », `type -t ls` n'affiche que `alias`, `.*` inclut `.` et `..` (faux sous bash 5.2 de Debian 13).

Web
- `ch.search(mask)` → 7 : c'est 6 (erreur du PDF du prof, que nous signalons déjà).
- `"Bonjour M\'sieur"` en PHP affiche `Bonjour M\'sieur` (le `\'` n'est pas un échappement entre guillemets doubles).
- `creation_compte.php` « commenté » : il a déplacé le `header()` du prof ; ses explications ne décrivent pas le vrai comportement.
- Exercice 14 : `^m[ai]is$|^m[ot]{2}s$` ne reconnaît pas « motts » (ni « mois »).
- `logout.php` avec `session_destroy()` : absent du fichier du prof.
- `header('location')` donne 302 (pas « 301/302 ») ; « table comptes(login, mdp) » au lieu de `logs(id, login, mot_passe)` du TP8 ; `rand(1,2)` au lieu de `rand(1,3)`.

Physique
- Aucune erreur de calcul (tout refait en Python). Imprécisions : deux modèles mélangés dans l'exercice 05, une unité fausse dans
  un distracteur du QCM 19, notations C / W / E qui entrent en conflit avec les nôtres, 10 QCM sans explication.

## 3. À ne pas reprendre non plus

- Les phrases tirées de la copie ou du compte rendu d'un élève : « Sur ta copie tu as écrit… », « ton corrigé disait… »,
  « Ta fiche de révision disait 3 », « Dans ton CR, tu avais ajouté… ».
- Les captures d'écran des TP (`img/`) et les comptes rendus `.odt` (`cr/`) : non examinés, ils peuvent contenir le travail ou le nom d'un élève.
- Son `creation_compte.php` commenté (TP6 « à rendre » d'après le sujet).
- Le contenu hors cours présenté comme du cours (LAN/WAN, « Apache ≈ 80 % », sed, tee, ps/top/kill…), sauf avec la mention « hors cours ».
- Son DS réel de Leroy : notre contrôle 4 est plus complet (ses réponses de la page 1 sont identiques aux nôtres).

## 4. Ce qui vaut la peine d'être repris (à valider)

Linux
1. Une série d'exercices corrigés par chapitre (onglet Exercices) : chemins et `cd -`, conversions de droits, cas alice/bob/carl,
   sticky bit, 6 calculs de umask, attributs après cp/mv, X majuscule, interne/externe et PATH, ordre des redirections, `ls > wc`
   et `ls | wc`, lecture de /etc/passwd, adduser/useradd. Chaque réponse revérifiée en l'exécutant.
2. Questions de quiz sur la VM et Debian (TP1) : aucune chez nous.
3. Pièges utiles en `<Verifie>` (répertoire « vide » qui contient . et .., nombre de liens, ligne « total », `which cd`…).
4. Un mémo de commandes limité au programme du prof (ressource Leroy).
5. Petits manques : raccourcis nano, `wc -L/-c/-m`, `cat -b`, tty7, `apt`.

Web
1. **TP5 « Initiation PHP » et TP7 « Sessions »** : le contenu des sujets du prof (TP6 et TP8) montre qu'ils existent. Il faut
   les sujets PDF (camarade ou prof). Notre « TP5 » barrière est en fait un mini-projet sans numéro.
2. Exercices corrigés De Cecco (aucun chez nous) : à réécrire et tester à partir de ses exercices.
3. Dans le chapitre 06 : guillemets PHP, `isset`, `exit` après `header`, sessions et cookies (marqués hors sujet si absents du prof).
4. Tableau des codes HTTP et des `readyState` (chapitre 05).
5. QCM : piocher dans ses catégories PHP, Sécurité, Chemins.

Physique
1. D'abord obtenir le PDF original du TD de régime continu (prof ou camarade), sans quoi tout reste non officiel.
2. Ensuite : un chapitre « Régime continu » (lois d'Ohm, Kirchhoff, puissance, Thévenin, capteurs), ses exercices 02, 04, 05, 07
   et 08 (justes), une partie de ses QCM, son DS blanc en questions à taper.

Contrôles
- Il n'a qu'un vrai contrôle (le contrôle 4 de Leroy, page 1), déjà chez nous en entier. Ses DS blancs (Linux, web, physique) sont
  inventés : utiles comme entraînement, à marquer « DS blanc, pas un sujet du prof ».

## 5. Points à régler chez nous (trouvés pendant l'audit)

- **TP6 De Cecco** : `www/creation_compte.php` et le terminal du chapitre 06 publient le fichier déjà commenté, alors que le sujet
  le demande « à rendre ». Décision du 4 décembre 2026 : tout le monde l'a rendu, la correction reste publiée.
- **Numérotation De Cecco** : « TP5 » = mini-projet barrière ; TP5 (initiation PHP) et TP7 (sessions) manquent.
- **manuel.yaml** : le contrôle du 7 décembre « Le début du chapitre 3 » est en Physique-chimie avec `prof: de-cecco`. Vérifié le 4 décembre 2026 : c'est juste (contrôle de physique avec E. De Cecco), rien à corriger.
- Son site n'a ni `noindex` ni robots.txt (le nôtre n'est pas référencé), charge Google Fonts, et a un mode d'édition par jeton
  GitHub stocké dans le navigateur : à ne pas reprendre tel quel en cas de fusion technique.
