---
titre: "TP4 — JavaScript et sécurité (expressions régulières)"
matiere: Informatique
prof: de-cecco
date: 2026-09-25
numero: 4
version: original
resume: Contrôler la saisie d'un formulaire en JS avec des expressions régulières avant d'activer le bouton d'envoi.
tags: [javascript, regexp, formulaire, sécurité]
preparation:
  - "La page login.html et son script static/js/login.js."
  - "Le cours du prof sur les expressions régulières (le sujet le place sur l'ENT, il est joint ici)."
  - "Un navigateur avec la console (F12) pour tester les regex."
sources: "Résumé rédigé par le site à partir du sujet du TP4 (PDF du prof, 1 p.) et du cours du prof sur les regexp (5 p.). Non relu par le prof."
verification: "Les cinq regex du TP (écrites dans le chapitre 04) ont été testées avec Node sur des exemples acceptés et refusés, dont 99/99/2026 pour la date."
aVerifier:
  - "Les fichiers du dossier www publiés ne sont pas les fichiers de départ distribués : login.js contient déjà une regex de mot de passe, et le login.html distribué chargeait le script par un chemin absolu de clé USB : dans la copie publiée, ce chemin est remplacé par static/js/login.js."
fichiers:
  - nom: Sujet du TP4 (PDF)
    chemin: tp/TP4/TP4-sujet-JS-et-securite.pdf
    origine: prof
    nature: sujet
  - nom: Cours — les expressions régulières (PDF)
    chemin: tp/TP4/TP4-cours-regexp.pdf
    origine: prof
    nature: cours
  - nom: TP4 complet — sujet + cours + fichiers du site (zip)
    chemin: tp/TP4.zip
    origine: copie
    nature: depart
    note: "login.js contient déjà une regex de mot de passe : ce n'est pas le dossier de départ distribué. Dans login.html, le chemin de clé USB du script est remplacé par static/js/login.js (l'original contenait un nom de compte)"
---

Le bouton d'envoi ne se déverrouille que si la saisie est valide :

1. uniquement des chiffres ;
2. uniquement des lettres ;
3. uniquement des minuscules ;
4. une date au format `JJ/MM/AAAA` ;
5. un mot de passe d'au moins 8 caractères avec majuscule, minuscule, chiffre, et seulement `*` ou `!` comme caractères spéciaux.

Le cours sur les regexp (méta-caractères, quantificateurs, utilisation en JS et PHP) est fourni avec le TP.

**Garde-fou, pas sécurité.** Le sujet le dit : un contrôle en JavaScript tourne chez le client et se contourne (console F12, requête envoyée à la main). Il évite d'envoyer des saisies absurdes, mais le serveur doit tout revérifier (voir le chapitre 06, partie sécurité).

**Le n°4 ne vérifie que la forme :** `^\d{2}\/\d{2}\/\d{4}$` accepte aussi `99/99/2026`.
