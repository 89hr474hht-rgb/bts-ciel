-- creation_db.sql (TP8, initiation SQL) : crée la base meteo, la table logs et l'utilisateur eleve
-- À lancer en root : sudo mysql < creation_db.sql

-- On repart de zéro : supprime la base et l'utilisateur s'ils existent déjà
-- (IF EXISTS : pas d'erreur au tout premier lancement)
DROP DATABASE IF EXISTS meteo;
DROP USER IF EXISTS 'eleve'@'%';
-- Utilisateur anonyme (login vide) que créent certaines installations : il passe avant 'eleve'@'%'
-- pour les connexions locales, et eleve est alors refusé (Access denied). Sans lui, rien ne change.
DROP USER IF EXISTS ''@'localhost';

-- Crée la base meteo, puis travaille dedans
CREATE DATABASE meteo;
USE meteo;

-- Table des comptes : un id unique auto-incrémenté (clé primaire),
-- un login et un mot de passe de 20 caractères au plus
CREATE TABLE IF NOT EXISTS logs (
    id INT NOT NULL AUTO_INCREMENT,
    login VARCHAR(20) NOT NULL,
    mot_passe VARCHAR(20) NOT NULL,
    PRIMARY KEY (id)
);

-- En plus du sujet : la table des relevés, pour pouvoir charger releves.sql
CREATE TABLE IF NOT EXISTS releves (
    id INT NOT NULL AUTO_INCREMENT,
    temp INT,
    hygro INT,
    pression INT,
    qual_air INT,
    PRIMARY KEY (id)
);

-- Utilisateur eleve (mot de passe eleve) ; '%' = il peut se connecter depuis n'importe quelle machine
CREATE USER IF NOT EXISTS 'eleve'@'%' IDENTIFIED BY 'eleve';
-- Tous les droits sur toutes les tables (*) de la base meteo, et seulement sur elle
GRANT ALL PRIVILEGES ON meteo.* TO 'eleve'@'%';
-- Recharge les droits
FLUSH PRIVILEGES;
