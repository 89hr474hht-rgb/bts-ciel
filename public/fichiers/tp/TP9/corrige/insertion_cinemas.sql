-- insertion_cinemas.sql : données d'exemple ajoutées par le site (pas un fichier du prof)
-- Le sujet ne donne aucune donnée sur les cinémas ni les séances : celles-ci sont inventées
-- pour pouvoir tester les questions 2, 6, 10, 13, 15 et 16. Les cinémas « Gaumont Wilson »
-- et « Cap Ciné » sont ceux cités dans les questions ; « Le Méliès » est ajouté.
-- À lancer après insertion_donnees_corrigee.sql : mysql -u cinema_admin -p < insertion_cinemas.sql

USE cinema;

INSERT INTO cinemas (id, nom) VALUES
  (1, 'Gaumont Wilson'),
  (2, 'Cap Ciné'),
  (3, 'Le Méliès');

-- Films : 1 Crash, 2 Faux-Semblants, 3 Pulp Fiction, 4 Dogville, 5 Breaking the waves,
-- 6 Alamo, 7 Dangereusement vôtre, 8 Chasseur blanc cœur noir, 9 American Beauty,
-- 10 Kill Bill, 11 Django Unchained, 12 Rio Bravo
INSERT INTO projections (cinema_id, film_id, date_projection) VALUES
  -- Gaumont Wilson
  (1, 1, '2017-05-10'),
  (1, 3, '2018-03-14'),
  (1, 10, '2018-10-03'),
  (1, 11, '2019-02-20'),
  (1, 9, '2020-09-16'),
  -- Cap Ciné
  (2, 5, '2018-06-13'),
  (2, 3, '2019-11-06'),
  (2, 4, '2021-04-07'),
  (2, 2, '2022-10-26'),
  (2, 10, '2023-01-18'),
  -- Le Méliès : a projeté tous les films (question 15)
  (3, 1, '2016-11-09'),
  (3, 2, '2017-10-31'),
  (3, 3, '2018-05-23'),
  (3, 4, '2019-03-13'),
  (3, 5, '2019-09-25'),
  (3, 6, '2020-07-08'),
  (3, 7, '2021-06-30'),
  (3, 8, '2021-12-01'),
  (3, 9, '2022-02-09'),
  (3, 10, '2022-11-16'),
  (3, 11, '2023-03-22'),
  (3, 12, '2023-07-19');
