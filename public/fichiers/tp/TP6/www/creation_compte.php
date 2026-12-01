<?php
    // Vérifie que le login et le mot de passe saisis contiennent chacun entre 4 et 8 caractères
    if(iconv_strlen($_POST['login'])>=4 AND iconv_strlen($_POST['login'])<=8 AND iconv_strlen($_POST['pwd'])>=4 AND iconv_strlen($_POST['pwd'])<=8)
    {
        // Lit le fichier logins.txt ligne par ligne dans un tableau et initialise le témoin d'existence du login à 0
        $data = file("logins.txt");
        $logExist = 0;
        // Parcourt chaque ligne (chaque compte enregistré) du tableau $data
        foreach($data as $d) {
                // Découpe la ligne au niveau de l'espace pour séparer le login ($logs[0]) et le mot de passe ($logs[1])
                $logs = explode(" ",$d);
                // Supprime les caractères invisibles (notamment le saut de ligne \n) à la fin du mot de passe
                $logs[1] = trim($logs[1]);
                // Compare le login du fichier avec celui saisi dans le formulaire ; s'ils sont identiques, passe $logExist à 1
                if(strcmp($logs[0], $_POST["login"]) == 0) {
                    $logExist = 1;
                }
        }
        // Teste si le login saisi existe déjà dans le fichier
        if($logExist == 1) {
            // Redirige l'utilisateur vers la page l'informant que ce login est déjà utilisé
            header('location: login_deja_utilise.php');
        }
        // Sinon (si le login est disponible)
        else {
            // Ouvre le fichier logins.txt en mode ajout ("a" pour append) afin d'écrire à la fin sans effacer le contenu existant
            $fich = fopen("logins.txt", "a");
            // Écrit le nouveau login et le mot de passe séparés par un espace, suivis d'un retour à la ligne
            fwrite($fich, $_POST["login"] . " " . $_POST["pwd"] . "\n");
            // Ferme le fichier logins.txt pour libérer la ressource et valider l'enregistrement
            fclose($fich);
        }
    }
    else {
            // Si la longueur du login ou du mot de passe n'est pas comprise entre 4 et 8 caractères, redirige vers la page d'avertissement
            header('location: adv_caract_autor.php');
    }
    // Redirige l'utilisateur vers la page confirmant que le compte a bien été créé
    header('location: info_compte_cree.php');

?>
