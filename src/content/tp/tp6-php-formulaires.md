---
titre: "TP6 — PHP : les formulaires"
matiere: Informatique
prof: de-cecco
date: 2026-11-20
numero: 6
version: original
resume: Page de connexion et création de compte en PHP (GET/POST, $_POST, fichier logins.txt, require).
tags: [php, formulaire, côté serveur]
fichiers:
  - nom: Sujet du TP6 (PDF)
    chemin: tp/TP6/TP6-sujet-PHP-formulaires.pdf
  - nom: TP6 complet — sujet + fichiers du site (zip)
    chemin: tp/TP6.zip
---

**Programmation web — côté serveur.**

- Lancer le site : dans le dossier `www/`, `php -S localhost:8888` puis ouvrir `localhost:8888`.
- Formulaire de connexion en `POST` (`required`, `action="login.php"`), validation JS de la saisie.
- Lecture de `logins.txt` en PHP (`file`, `foreach`, `explode`, `trim`, `strcmp`, `header`).
- Création de compte, découpage des pages avec `require` (`tete.php`, `pied.php`).
