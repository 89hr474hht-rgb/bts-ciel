---
titre: "Les bases du HTML (exemple)"
matiere: Informatique
prof: de-cecco
date: 2026-09-23
resume: Cours d'exemple pour voir le rendu — structure d'une page, balises, attributs et chemins.
tags: [html, web, exemple]
fichiers:
  - nom: TP1 — sujet associé (PDF)
    chemin: tp/TP1/TP1-sujet-HTML.pdf
---

> **Cours d'exemple.** Ce contenu sert à montrer à quoi ressemble une page de cours : il sera remplacé par le vrai cours.

## 1. Le fond et la forme

Une page web repose sur deux langages :

- **HTML** décrit *ce qu'il y a* sur la page (titres, paragraphes, images, liens) : c'est **le fond** ;
- **CSS** décrit *comment c'est affiché* (couleurs, positions, tailles) : c'est **la forme**.

## 2. Les balises

Le HTML est fait de **balises** entre chevrons. La plupart vont par paire, une ouvrante et une fermante :

```html
<h1>Météo de Chelles</h1>
<p>Il fait <strong>12 °C</strong> aujourd'hui.</p>
```

Certaines n'ont pas de fermante, comme `<img>` ou `<br>`.

### Les attributs

Une balise peut avoir des **attributs** qui la précisent :

```html
<img src="static/images/fond.jpg" alt="Fond du site">
<a href="https://meteofrance.com" target="_blank">Météo-France</a>
```

| Balise | Rôle | Exemple d'attribut |
|---|---|---|
| `<a>` | lien | `href`, `target` |
| `<img>` | image | `src`, `alt` |
| `<ul>` / `<li>` | liste | — |
| `<div>` | bloc pour regrouper | `class`, `id` |

## 3. Les chemins

| Système | Exemple |
|---|---|
| Windows | `C:\dossier\page.html` |
| Linux / macOS | `/home/moi/www/page.html` |
| Web (relatif à la racine du site) | `/static/images/logo.gif` |

> **À retenir** — un chemin qui commence par `/` part de la racine du site ; sans `/`, il part du dossier de la page.

## 4. Structure minimale d'une page

```html
<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8">
    <title>Ma page</title>
  </head>
  <body>
    <h1>Bonjour</h1>
  </body>
</html>
```

1. `<head>` contient les informations sur la page (titre, encodage, liens vers le CSS).
2. `<body>` contient ce qui s'affiche.
