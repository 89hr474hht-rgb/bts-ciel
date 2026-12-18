-- insertion_donnees_corrigee.sql : copie du fichier insertion_donnees.sql du prof,
-- seule modification : les dates de naissance écrites AAAA-MM-JJ (format d'une colonne DATE).
-- Avec '20-06-1967', MariaDB refuse la ligne : Incorrect date value.
-- À lancer après creation_cinema.sql : mysql -u cinema_admin -p < insertion_donnees_corrigee.sql

USE `cinema`;

INSERT INTO personnes (id, nom, prenom, date_naissance) VALUES
  (1, 'Kidman', 'Nicole', '1967-06-20'),
  (2, 'Bettany', 'Paul', '1971-05-27'),
  (3, 'Watson', 'Emily', '1967-01-14'),
  (4, 'Skarsgard', 'Stellan', '1951-06-13'),
  (5, 'Travolta', 'John', '1954-02-18'),
  (6, 'L.Jackson', 'Samuel', '1948-12-21'),
  (7, 'Willis', 'Bruce', '1955-03-19'),
  (8, 'Irons', 'Jeremy', '1948-09-19'),
  (9, 'Spader', 'James', '1960-02-07'),
  (10, 'Hunter', 'Holly', '1958-03-20'),
  (11, 'Arquette', 'Rosanna', '1959-08-10'),
  (12, 'Wayne', 'John', '1907-05-26'),
  (13, 'Von Trier', 'Lars', '1956-04-30'),
  (14, 'Tarantino', 'Quentin', '1963-03-27'),
  (15, 'Cronenberg', 'David', '1943-03-15'),
  (16, 'Mazursky', 'Paul', '1930-04-25'),
  (17, 'Jones', 'Grace', '1948-05-19'),
  (18, 'Glen', 'John', '1932-05-15'),
  (19, 'Eastwood', 'Clint', '1930-05-31'),
  (20, 'Spacey', 'Kevin', '1959-07-26'),
  (21, 'Mendes', 'Sam', '1965-08-01'),
  (22, 'Jolie', 'Angelina', '1975-06-04'),
  (23, 'Turman', 'Umma', '1970-04-29');

INSERT INTO films (id, titre, genre, annee_sortie) VALUES
  (1, 'Crash', 'Drame', 1996),
  (2, 'Faux-Semblants', 'Epouvante', 1988),
  (3, 'Pulp Fiction', 'Policier', 1994),
  (4, 'Dogville', 'Drame', 2002),
  (5, 'Breaking the waves', 'Drame', 1996),
  (6, 'Alamo', 'Western', 1960),
  (7, 'Dangereusement vôtre', 'Espionnage', 1985),
  (8, 'Chasseur blanc, cœur noir', 'Drame', 1989),
  (9, 'American Beauty', 'Drame', 1999),
  (10, 'Kill Bill', 'Thriller', 2003),
  (11, 'Django Unchained', 'Western', 2012),
  (12, 'Rio Bravo', NULL, NULL);

INSERT INTO participations (film_id, personne_id, role) VALUES
  (1, 9, 'acteur'),
  (1, 10, 'acteur'),
  (1, 11, 'acteur'),
  (1, 15, 'realisateur'),
  (2, 8, 'acteur'),
  (2, 15, 'realisateur'),
  (3, 5, 'acteur'),
  (3, 6, 'acteur'),
  (3, 7, 'acteur'),
  (3, 14, 'realisateur'),
  (3, 23, 'acteur'),
  (4, 3, 'acteur'),
  (4, 4, 'acteur'),
  (4, 13, 'realisateur'),
  (5, 1, 'acteur'),
  (5, 2, 'acteur'),
  (5, 4, 'acteur'),
  (5, 13, 'realisateur'),
  (6, 12, 'realisateur'),
  (7, 16, 'acteur'),
  (7, 18, 'realisateur'),
  (8, 19, 'realisateur'),
  (9, 20, 'acteur'),
  (9, 21, 'realisateur'),
  (10, 14, 'realisateur'),
  (11, 14, 'realisateur'),
  (12, 12, 'acteur');

