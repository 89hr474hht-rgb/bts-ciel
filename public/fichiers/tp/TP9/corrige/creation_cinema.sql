-- creation_cinema.sql : corrigé proposé par le site (pas un corrigé du prof)
-- TP9 : base de données « cinema » (films, personnes, cinémas)
-- À lancer en root : sudo mysql < creation_cinema.sql

-- On repart de zéro : IF EXISTS évite l'erreur au tout premier lancement
DROP DATABASE IF EXISTS cinema;
DROP USER IF EXISTS 'cinema_admin'@'localhost';
DROP USER IF EXISTS 'cinema_web'@'localhost';

-- utf8mb4 : accepte tous les caractères (« vôtre », « cœur »)
CREATE DATABASE cinema CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE cinema;

-- Entité PERSONNE (acteurs et réalisateurs : une même personne peut être les deux)
CREATE TABLE personnes (
    id INT PRIMARY KEY AUTO_INCREMENT NOT NULL,
    nom VARCHAR(30) NOT NULL,
    prenom VARCHAR(30) NOT NULL,
    date_naissance DATE
);

-- Entité FILM (genre et année peuvent être inconnus : Rio Bravo)
CREATE TABLE films (
    id INT PRIMARY KEY AUTO_INCREMENT NOT NULL,
    titre VARCHAR(60) NOT NULL,
    genre VARCHAR(20),
    annee_sortie YEAR
);

-- Entité CINEMA (absente des données du sujet, mais les questions 2, 6, 10, 13, 15 et 16 en ont besoin)
CREATE TABLE cinemas (
    id INT PRIMARY KEY AUTO_INCREMENT NOT NULL,
    nom VARCHAR(40) NOT NULL
);

-- Association PARTICIPER : personne (0,N) — film (1,N), avec un attribut : le rôle.
-- Association N:N → table de jointure ; clé primaire composée.
-- Le rôle fait partie de la clé : une personne peut jouer ET réaliser le même film.
CREATE TABLE participations (
    film_id INT NOT NULL,
    personne_id INT NOT NULL,
    role ENUM('acteur', 'realisateur') NOT NULL,
    PRIMARY KEY (film_id, personne_id, role),
    CONSTRAINT fk_participations_film FOREIGN KEY (film_id) REFERENCES films(id) ON DELETE CASCADE,
    CONSTRAINT fk_participations_personne FOREIGN KEY (personne_id) REFERENCES personnes(id) ON DELETE CASCADE
);

-- Association PROJETER : cinéma (0,N) — film (0,N), avec un attribut : la date.
-- La date fait partie de la clé : un cinéma peut repasser le même film une autre année.
CREATE TABLE projections (
    cinema_id INT NOT NULL,
    film_id INT NOT NULL,
    date_projection DATE NOT NULL,
    PRIMARY KEY (cinema_id, film_id, date_projection),
    CONSTRAINT fk_projections_cinema FOREIGN KEY (cinema_id) REFERENCES cinemas(id) ON DELETE CASCADE,
    CONSTRAINT fk_projections_film FOREIGN KEY (film_id) REFERENCES films(id) ON DELETE CASCADE
);

-- Utilisateurs (virtuels) de la base, avec seulement les droits nécessaires (cours, IV.2)
-- cinema_admin : gère le contenu (ajoute, modifie, supprime des films, des séances…)
CREATE USER 'cinema_admin'@'localhost' IDENTIFIED BY 'Adm1n-Cine-TP9';
GRANT SELECT, INSERT, UPDATE, DELETE ON cinema.* TO 'cinema_admin'@'localhost';
-- cinema_web : utilisé par le site pour afficher les films ; il ne peut que lire
CREATE USER 'cinema_web'@'localhost' IDENTIFIED BY 'W3b-Cine-TP9';
GRANT SELECT ON cinema.* TO 'cinema_web'@'localhost';
-- Prise en compte immédiate des droits
FLUSH PRIVILEGES;
