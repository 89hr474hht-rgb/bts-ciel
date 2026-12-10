# Connexion « Mon espace » avec son compte Pronote : projet

État au 11 décembre 2026 : **rien n'est en place**. Le bouton « Se connecter » affiche seulement « En maintenance ».
Ce document décrit ce qui est possible, comment, et ce qui reste à décider avant d'écrire le code.

## 1. Ce qu'on veut

- Chacun se connecte avec **son propre compte Pronote**, sur le site.
- Chaque connexion est **propre à un appareil** : un PC connecté le reste, sans retaper quoi que ce soit.
  On peut connecter un seul appareil ou plusieurs.
- Une page **Appareils** sur le site (pas dans Pronote) : voir les appareils connectés à son compte, les renommer,
  en déconnecter un à tout moment.
- L'emploi du temps et les devoirs communs à la classe restent fournis par **un seul compte** (la synchro actuelle,
  inchangée). Le compte de chacun sert seulement à ses données à lui : notes, moyennes, devoirs faits ou non,
  absences, bulletins, messagerie…
- Priorité : **la sécurité**.

## 2. Ce qui bloque un site statique

Le site est un site statique (GitHub Pages) : pas de serveur. Le navigateur ne peut pas parler directement à Pronote :
essai du 11 décembre 2026 sur le serveur Pronote du lycée, une requête venant d'une autre adresse (CORS) n'est pas
autorisée (pas d'en-tête `Access-Control-Allow-Origin`, requête préalable refusée en 501).
Papillon n'a pas ce problème parce que c'est une application, pas une page web.

Il faut donc **un petit relais** en ligne qui transmet les requêtes du navigateur vers Pronote.

## 3. Architecture proposée

| Morceau | Où | Rôle | Ce qu'il garde |
|---|---|---|---|
| Site | GitHub Pages (comme aujourd'hui) | Interface ; bibliothèque `pawnote-lts` (déjà utilisée par la synchro) exécutée **dans le navigateur** | Rien sur le serveur |
| Relais | Cloudflare Worker (gratuit jusqu'à 100 000 requêtes par jour) | Transmet vers **le seul serveur Pronote du lycée** (liste blanche) ; refuse un appareil déconnecté | Rien : ni contenu, ni jeton, ni journal des données |
| Registre des appareils | Base Cloudflare D1 (gratuite) | Liste des appareils de chaque compte du site ; « part de clé » de chaque appareil | Identifiants tirés au hasard, nom d'appareil choisi par l'élève, dates, clés publiques. **Aucun nom, aucun identifiant Pronote, aucune note** |

Supabase (déjà relié à cette session) peut remplacer Cloudflare pour le registre ; Cloudflare reste plus simple pour le relais.

## 4. Connecter un appareil

1. Sur Pronote (navigateur), l'élève clique « Se connecter avec l'appli mobile », choisit un code à 4 chiffres :
   Pronote affiche un QR code. Cette méthode marche **même avec l'ENT** (c'est celle de la synchro actuelle et de Papillon).
2. Sur le site : il scanne le QR code (caméra du téléphone) ou dépose une capture d'écran (PC), puis tape le code.
   Sans ENT, l'identifiant et le mot de passe Pronote marchent aussi ; **le mot de passe n'est jamais enregistré**.
3. Pronote donne un **jeton propre à cet appareil** (chaque appareil a son identifiant ; un jeton ne sert que sur l'appareil qui l'a reçu).
4. Premier appareil : le site crée un compte du site. Appareil suivant : « Relier à mon compte » en scannant un code
   affiché sur un appareil déjà connecté (comme WhatsApp Web), puis connexion Pronote sur ce nouvel appareil.

Le compte du site n'est pas lié à l'identité Pronote côté serveur : personne ne peut voir ou déconnecter les appareils
d'un autre en se faisant passer pour lui, et le serveur ne sait pas qui est qui.

## 5. Rester connecté (et pouvoir être déconnecté)

- Chaque appareil crée au premier passage **une paire de clés non exportable** (WebCrypto, gardée dans IndexedDB) :
  le registre ne connaît que la clé publique ; chaque requête au relais est signée.
- Le jeton Pronote est gardé **chiffré** sur l'appareil, avec une clé formée de deux moitiés : une sur l'appareil
  (non exportable), une dans le registre (donnée seulement à un appareil non déconnecté).
- **Déconnecter un appareil** (depuis n'importe quel autre appareil du compte, ou depuis lui-même) supprime sa moitié
  de clé dans le registre : son jeton devient illisible et le relais le refuse. Au passage suivant, l'appareil efface tout.
- Pronote renouvelle le jeton à chaque connexion : l'appareil remplace l'ancien automatiquement.
- Les notes et autres données personnelles ne sont **pas gardées** sur l'appareil : elles sont relues à l'ouverture.

**Limite honnête** : « toujours connecté » tant que Pronote garde le jeton valable. Pronote l'annule si l'élève change
son mot de passe, et en général au changement d'année scolaire. Il faut alors refaire le QR code (une minute).

## 6. Page « Appareils »

Pour chaque appareil : nom (« PC de la maison », modifiable), type (téléphone, ordinateur), date de connexion,
dernière utilisation, « cet appareil ». Boutons : renommer, déconnecter, tout déconnecter sauf celui-ci.
Option possible : limiter le nombre d'appareils (ex. 3 par compte).

## 7. Sécurité : risques et parades

| Risque | Parade |
|---|---|
| Script injecté dans le site (XSS) : il pourrait utiliser les jetons des appareils connectés | Pas de script tiers (déjà le cas) ; politique de sécurité du contenu (`<meta http-equiv="Content-Security-Policy">`) ; textes venant de Pronote (devoirs en HTML) nettoyés avant affichage ; clés non exportables |
| Adresse partagée : sur `github.io`, tous les sites Pages d'un même compte GitHub partagent le stockage du navigateur | Un seul site Pages dans le compte (ou l'organisation `ciel-bts`) ; pas de page de redirection publiée dans le même compte après le changement d'adresse |
| Relais détourné pour attaquer d'autres sites | Liste blanche : seul le serveur Pronote du lycée ; requêtes signées par un appareil enregistré ; limite de débit |
| Relais qui verrait les échanges | Code du relais court et public dans ce dépôt ; aucun journal du contenu ; le mot de passe n'y passe pas avec la méthode QR |
| Téléphone ou PC perdu ou volé | Déconnexion à distance depuis un autre appareil ; en dernier recours, changer le mot de passe Pronote (annule tous les jetons) |
| Faux site qui imite celui-ci pour voler des QR codes | Le QR code Pronote expire vite et demande le code à 4 chiffres ; rappeler l'adresse officielle dans l'Aide |
| Données personnelles (RGPD) | Rien de personnel stocké côté serveur ; notice d'information dans l'Aide ; suppression du compte du site en un clic |
| Licence | `pawnote-lts` est sous GPL-3.0 : le code du site qui l'embarque doit rester public (c'est déjà le cas) |

Les règles du dépôt ne changent pas : aucune donnée personnelle dans le dépôt ni dans les pages publiées.
Les données de chaque élève n'existent que dans son navigateur, le temps de les afficher.

## 8. À décider avant de commencer

1. **Hébergement du relais et du registre** : Cloudflare (recommandé, il faut créer un compte gratuit) ou Supabase.
2. **Comment la classe se connecte à Pronote** : par l'ENT (méthode QR seulement) ou avec identifiant et mot de passe.
3. **Nombre d'appareils** par compte : libre ou limité.
4. **Prévenir le lycée** (responsable informatique ou référent RGPD) : conseillé avant d'ouvrir à toute la classe.

## 9. Étapes

1. Relais + connexion QR sur **un seul appareil**, testée avec le compte du mainteneur uniquement.
2. Registre, clés en deux moitiés, page « Appareils », déconnexion à distance.
3. Données personnelles : notes et moyennes, devoirs (fait / pas fait), absences, puis le reste.
4. Relecture de sécurité, notice dans l'Aide, ouverture à la classe.
