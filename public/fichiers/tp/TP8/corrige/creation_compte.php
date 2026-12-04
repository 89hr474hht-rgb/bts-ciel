<?php
    // creation_compte.php : corrigé proposé par le site (pas un corrigé du prof)
    // Reçoit le formulaire de creer_compte.php (méthode POST) et ajoute le compte dans la base.

    // Login et mot de passe doivent faire de 4 à 8 caractères (iconv_strlen compte les caractères, accents compris)
    if(iconv_strlen($_POST['login'])>=4 AND iconv_strlen($_POST['login'])<=8 AND iconv_strlen($_POST['pwd'])>=4 AND iconv_strlen($_POST['pwd'])<=8)
    {
        try // si une erreur survient dans ce bloc, on saute au catch
        {
            // Paramètres de connexion ($dsn), puis connexion avec PDO
            require('acces_base.php');
            $conn = new PDO($dsn);
            // Toute erreur SQL déclenche une exception PDOException
            $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            if($conn)
            {
                // Ce que l'utilisateur a tapé
                $login = $_POST["login"];
                $pwd = $_POST["pwd"];
                
                // Ecrire la requete : ce login existe-t-il déjà dans la table logs ?
                $sql = "SELECT * FROM logs WHERE login = ?;";
                $results = $conn->prepare($sql);
                $results->execute(array($login));
                // Tableau des lignes trouvées (vide si le login est libre)
                $res = $results->fetchAll(PDO::FETCH_ASSOC);
                // si le login n'existe pas deja
                if(empty($res)) {

                    // completer la requete : ajoute le compte ; l'id est calculé par MySQL (AUTO_INCREMENT)
                    $sql = "INSERT INTO logs (login, mot_passe) VALUES (?,?);";
                    $results = $conn->prepare($sql);
                    // Les deux ? reçoivent le login puis le mot de passe
                    $results->execute(array($login, $pwd));
                    // Page « Compte créé »
                    header('location: info_compte_cree.php');
                }
                else { // sinon on redirige vers une page d'avertissement
                    header('location: login_deja_utilise.php');
                }
            }
        }
        catch (PDOException $e) // erreur de connexion ou de requête : on affiche le message
        {
            echo $e->getMessage();
        }
    }
    else {
            // Longueur incorrecte : page d'avertissement « 4 à 8 caractères »
            header('location: adv_caract_autor.php');
    }
    
?>
