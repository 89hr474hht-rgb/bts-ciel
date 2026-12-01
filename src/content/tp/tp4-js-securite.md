---
titre: "TP4 — JavaScript et sécurité (expressions régulières)"
matiere: Informatique
prof: de-cecco
date: 2026-09-25
numero: 4
version: original
resume: Contrôler la saisie d'un formulaire en JS avec des expressions régulières avant d'activer le bouton d'envoi.
tags: [javascript, regexp, formulaire, sécurité]
fichiers:
  - nom: Sujet du TP4 (PDF)
    chemin: tp/TP4/TP4-sujet-JS-et-securite.pdf
  - nom: Cours — les expressions régulières (PDF)
    chemin: tp/TP4/TP4-cours-regexp.pdf
  - nom: TP4 complet — sujet + cours + fichiers du site (zip)
    chemin: tp/TP4.zip
---

Le bouton d'envoi ne se déverrouille que si la saisie est valide :

1. uniquement des chiffres ;
2. uniquement des lettres ;
3. uniquement des minuscules ;
4. une date au format `JJ/MM/AAAA` ;
5. un mot de passe d'au moins 8 caractères avec majuscule, minuscule, chiffre, et seulement `*` ou `!` comme caractères spéciaux.

Le cours sur les regexp (méta-caractères, quantificateurs, utilisation en JS et PHP) est fourni avec le TP.
