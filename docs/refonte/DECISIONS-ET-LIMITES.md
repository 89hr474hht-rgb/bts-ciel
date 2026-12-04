# Refonte : points à faire valider et limites

3 décembre 2026. Ce qui demande une décision (de la classe, d'un prof ou de l'établissement) et ce qui n'a pas pu être vérifié. Aucun de ces points n'a été tranché à la place des personnes concernées.

## 1. Décisions de la classe / du responsable du site

| # | Sujet | Situation | Proposition |
|---|---|---|---|
| D1 | **Accès à la vie de classe** | Tout le site est public (GitHub Pages). Rien n'est caché derrière une fausse protection. | Options détaillées dans `docs/SECURITE.md` §2 ; recommandation : second site protégé (Cloudflare Access) si l'emploi du temps doit être réservé, sinon assumer le public. |
| D2 | **Purge de l'historique Git** | L'adresse IP interne du lycée et d'anciennes métadonnées de documents sont encore dans l'historique public (plus dans les fichiers). | `git filter-repo` + publication forcée : irréversible, à décider explicitement. |
| D3 | **Dossiers `www` des TP2, TP4 et TP6 (Web)** | Ce ne sont pas les fichiers de départ distribués mais un travail d'élève en cours, déjà commenté. Le TP6 contient `creation_compte.php`, livrable « à rendre avec le compte rendu ». Ils sont marqués « Copie modifiée » avec une note. | Si le TP6 est noté : retirer `www` du TP6 (déplacement hors du site, réversible). Dans tous les cas : demander les vrais fichiers de départ au prof. |
| D4 | **Fiche d'exercices de maths (complexes)** | `02-nombres-complexes-fiche-originale.pdf` semble extraite d'un livre publié (ISBN imprimé) ; c'est aussi la pièce jointe Pronote du devoir. | Demander au prof si la diffusion est permise ; sinon garder uniquement la page d'exercices (énoncés reformulés + résultats). |
| D6 | **Métadonnées des sujets C++ (NEOU)** | Les 5 sujets originaux de TP portent dans leurs propriétés PDF le nom d'une personne tierce (autrice probable du document d'origine). Ce sont des originaux : le site ne les modifie pas. | Demander au prof si ces sujets peuvent être publiés tels quels ; sinon publier une copie aux métadonnées vidées, marquée « Copie modifiée ». |
| D5 | **Égalité retirée jusqu'au 8 décembre** | Dans un exercice du site sur les complexes, l'égalité (1+i)/(1−i) = i donnait la réponse d'une question du devoir maison. Elle est en commentaire dans le fichier. | La remettre après le 7 décembre (voir le commentaire dans `src/content/exercices/el-handouz-02-nombres-complexes.mdx`). |

## 2. À demander aux profs

| # | Prof / matière | Point |
|---|---|---|
| P1 | Tous | **Droits de diffusion** des documents originaux publiés (cours, sujets, fichiers). La page Bibliothèque l'indique : « à confirmer avec eux ». |
| P2 | Physique | Droits du classeur `Bode.xls` (outil d'un tiers, licence non indiquée). |
| P2b | Physique | Erreurs relevées dans les sujets (fil intérieur au lieu de la tresse, λ pour la période, −65° calculé alors que la figure donne −72°, « 360°C »), numérotation « TP 24 » dans le PDF du TP2, notation ω₀ (sujet) ou ωc (site, maths). |
| P2c | Physique | Le TP1 est-il noté ? Si oui, les ordres de grandeur de déphasage donnés sur sa page et l'exercice 8 du chapitre 1 sont peut-être à retirer. Pour le TP2 (compte rendu noté), les fréquences de coupure ont été retirées de la page et des exercices. |
| P3 | Maths | Erreur probable dans la fiche (ex. 14 q. 4, `i` manquant) ; deux corrections faites silencieusement par l'ancien site sont maintenant signalées (ex. 3 cas 15 à 17, ex. 10). Le cours de maths appelle « gain » le module de H, la physique réserve ce mot aux décibels. |
| P4 | Linux | Trois erreurs du diaporama du chapitre 3 (diapos 11, 12, 15) ; nom générique `eleve` dans les documents refaits (aussi un compte créé au TP3a) ; différences entre le `cigale.txt` fourni et celui créé par `setup-lycee.sh` ; droits de diffusion du binaire `sorties` ; masque `umask` par défaut de la VM du lycée (Debian 13 : 0002 pour un compte créé avec adduser). |
| P5 | Web | Ton des parties « Ce que ce code ne protège pas » (barrière sans authentification, logins lisibles) ; fichiers de départ des TP2, TP4, TP6 (voir D3). |
| P6 | C++ (A. Salamat) | Tous les sujets impriment « Le TP sera évalué » (TP1 à TP5). Par prudence, **aucune page de A. Salamat ne renvoie vers un corrigé** (ni vers la page de B. Neou du même TP). À confirmer : quels TP sont encore à rendre, et à partir de quand les corrigés peuvent être liés. |
| P6b | C++ (B. Neou / A. Salamat) | Les TP2 et TP3 de B. Neou (rien à rendre dans ce groupe) publient le corrigé d'un sujet identique au TP noté chez A. Salamat (à rendre le 7 décembre). La page Salamat n'y renvoie pas, mais le menu TP y mène. Si A. Salamat le demande : masquer le « Sujet + corrigé » et le zip de ces deux TP jusqu'au 8 décembre (déplacement réversible). |
| P6c | C++ (B. Neou) | Choix des corrigés du TP5 qui ne viennent pas du sujet : une température invalide ramène au menu, la fin d'entrée quitte comme `q`. |

## 3. Limites (ce qui n'a pas été vérifié)

- **Aucun test sur le matériel ou les logiciels de la salle** : pas de VM Debian (scripts Linux testés sous macOS avec des commandes simulées), pas de PHP (exemples PHP non exécutés, comportement tiré de la documentation), pas d'oscilloscope ni d'Excel (Bode.xls lu en Python).
- **Pronote réel** : la synchro n'a pas été lancée (règle du projet) ; les données affichées sont celles déjà présentes.
- **Contenus des profs** : aucune page n'est validée par un enseignant ; chaque page le dit dans son bloc « Statut ».
- **Lectures de PDF scannés** (maths) : une erreur de lecture d'un énoncé se répercuterait dans le calcul et la page ; les calculs eux-mêmes sont vérifiés par logiciel.
- **Navigateurs** : tests faits dans un navigateur Chromium (navigateur intégré) aux largeurs 320, 375, 820 et 1180 px, avec émulation tactile pour le téléphone. Pas de test sur un vrai iPhone ni sous Safari ou Firefox.
- **Accessibilité** : zones de toucher ≥ 44 px vérifiées par script sur 13 pages types ; pas d'audit complet au lecteur d'écran.
- **Recherche** : index construit à la compilation (titres, objectifs, noms de fichiers, TP) ; le texte intégral des cours n'est pas indexé.
- **C++** : programmes compilés et testés avec clang++ (macOS), jamais avec g++ sous Debian (une saisie comme `3.5abc` pour un `float` ne se comporte pas pareil). Deux PDF « Sujet + corrigé » de B. Neou (`tp/neou/TP1/01-sujet-et-corrige.pdf`, `tp/neou/TP5/05-sujet-et-corrige.pdf`) n'ont pas pu être régénérés (source introuvable) : le premier dit encore que la division par zéro « donne inf », le second montre l'ancien code sans test de saisie. Les pages des TP le signalent et les `.cpp` du zip sont à jour.
- **Correcteur des quiz** : il accepte les écritures équivalentes connues et refuse celles qui changent le sens, mais ne peut pas connaître toutes les variantes justes ; d'où le bouton « Ma réponse est aussi juste » qui prépare un signalement.
