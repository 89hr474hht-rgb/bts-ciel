-- insertion_users.sql : corrigé proposé par le site (pas un corrigé du prof)
-- À lancer après creation_db.sql : mysql -u eleve -p < insertion_users.sql

USE meteo;

-- Une seule requête, trois lignes séparées par des virgules, un point-virgule à la fin.
-- On ne donne pas l'id : MySQL le calcule (AUTO_INCREMENT).
-- Les mots de passe sont des VARCHAR : on les écrit entre apostrophes.
INSERT INTO logs (login, mot_passe) VALUES
('Jean', '123'),
('Jacques', '456'),
('Paul', '789');
