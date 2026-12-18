-- requetes.sql : corrigé proposé par le site (pas un corrigé du prof)
-- Réponses aux questions du TP9, numérotées comme dans le sujet.
-- À lancer après les trois scripts : mysql -u cinema_web -p < requetes.sql
-- (cinema_web suffit : il n'y a que des SELECT)

USE cinema;

-- 1. Titres des films dont le genre est « Drame »
SELECT titre FROM films WHERE genre = 'Drame';

-- 2. Films projetés au cinéma « Gaumont Wilson »
-- Jointure : films → projections → cinemas ; DISTINCT au cas où un film passe deux fois
SELECT DISTINCT f.titre
FROM films f
JOIN projections p ON p.film_id = f.id
JOIN cinemas c ON c.id = p.cinema_id
WHERE c.nom = 'Gaumont Wilson';

-- 3. Noms et prénoms des réalisateurs
-- DISTINCT : Tarantino a réalisé 3 films, on ne le veut qu'une fois
SELECT DISTINCT pe.nom, pe.prenom
FROM personnes pe
JOIN participations pa ON pa.personne_id = pe.id
WHERE pa.role = 'realisateur';

-- 4. Noms et prénoms des acteurs
SELECT DISTINCT pe.nom, pe.prenom
FROM personnes pe
JOIN participations pa ON pa.personne_id = pe.id
WHERE pa.role = 'acteur';

-- 5. Acteurs qui sont également réalisateurs
-- Deux conditions sur deux lignes différentes de participations : deux sous-requêtes
SELECT nom, prenom
FROM personnes
WHERE id IN (SELECT personne_id FROM participations WHERE role = 'acteur')
  AND id IN (SELECT personne_id FROM participations WHERE role = 'realisateur');

-- 6. Films (titres) projetés en 2018
SELECT DISTINCT f.titre
FROM films f
JOIN projections p ON p.film_id = f.id
WHERE YEAR(p.date_projection) = 2018;

-- 7. Titres des films réalisés par Lars von Trier
SELECT f.titre
FROM films f
JOIN participations pa ON pa.film_id = f.id
JOIN personnes pe ON pe.id = pa.personne_id
WHERE pa.role = 'realisateur' AND pe.nom = 'Von Trier' AND pe.prenom = 'Lars';

-- 8. Réalisateurs qui ont réalisé des films d'épouvante ET des films dramatiques
SELECT nom, prenom
FROM personnes
WHERE id IN (SELECT pa.personne_id FROM participations pa JOIN films f ON f.id = pa.film_id
             WHERE pa.role = 'realisateur' AND f.genre = 'Epouvante')
  AND id IN (SELECT pa.personne_id FROM participations pa JOIN films f ON f.id = pa.film_id
             WHERE pa.role = 'realisateur' AND f.genre = 'Drame');

-- 9. (et 12, posée deux fois) Acteurs qui n'ont pas joué dans des films dramatiques
-- On prend les acteurs, puis on retire ceux qui ont joué dans au moins un drame.
-- Piège : « WHERE genre <> 'Drame' » garderait un acteur qui a joué dans un drame ET
-- dans un autre film, et oublierait Rio Bravo (genre NULL : NULL <> 'Drame' n'est pas vrai).
SELECT DISTINCT pe.nom, pe.prenom
FROM personnes pe
JOIN participations pa ON pa.personne_id = pe.id
WHERE pa.role = 'acteur'
  AND pe.id NOT IN (SELECT pa2.personne_id FROM participations pa2 JOIN films f ON f.id = pa2.film_id
                    WHERE pa2.role = 'acteur' AND f.genre = 'Drame');

-- 10. Films où Nicole Kidman a joué et qui ont été projetés au cinéma « Cap Ciné »
SELECT DISTINCT f.titre
FROM films f
JOIN participations pa ON pa.film_id = f.id
JOIN personnes pe ON pe.id = pa.personne_id
JOIN projections p ON p.film_id = f.id
JOIN cinemas c ON c.id = p.cinema_id
WHERE pe.nom = 'Kidman' AND pe.prenom = 'Nicole' AND pa.role = 'acteur' AND c.nom = 'Cap Ciné';

-- 13. Acteurs qui ont joué dans des films projetés au cinéma « Cap Ciné » depuis 2019
SELECT DISTINCT pe.nom, pe.prenom
FROM personnes pe
JOIN participations pa ON pa.personne_id = pe.id
JOIN projections p ON p.film_id = pa.film_id
JOIN cinemas c ON c.id = p.cinema_id
WHERE pa.role = 'acteur' AND c.nom = 'Cap Ciné' AND p.date_projection >= '2019-01-01';

-- 15. Cinémas qui ont projeté tous les films
-- « Tous » : le nombre de films différents projetés = le nombre total de films
SELECT c.nom
FROM cinemas c
JOIN projections p ON p.cinema_id = c.id
GROUP BY c.id, c.nom
HAVING COUNT(DISTINCT p.film_id) = (SELECT COUNT(*) FROM films);

-- 16. Acteurs qu'il a été possible de voir dans tous les cinémas
-- Pour chaque acteur : dans combien de cinémas différents un de ses films est passé ?
SELECT pe.nom, pe.prenom
FROM personnes pe
JOIN participations pa ON pa.personne_id = pe.id AND pa.role = 'acteur'
JOIN projections p ON p.film_id = pa.film_id
GROUP BY pe.id, pe.nom, pe.prenom
HAVING COUNT(DISTINCT p.cinema_id) = (SELECT COUNT(*) FROM cinemas);
