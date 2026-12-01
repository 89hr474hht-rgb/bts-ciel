<?php
        //lecture fichier contenant les logins/mdp
        $data = file("logins.txt");

        // traitement de chaque ligne
        foreach($data as $d) {
                $logs = explode(" ",$d);
                $logs[1] = trim($logs[1]);
                // test si login et mdp correspondent a la saisie utilisateur
                if(strcmp($logs[0], $_POST["login"]) == 0 and strcmp($logs[1], $_POST["pwd"]) == 0) {
                        // on redirige l'utilisateur vers la page meteo (meteo.php)
                        header('location: meteo.php');
                        break;
                }
                else {
                        // on redirige l'utilisateur vers la page de connexion (index.php)
                        header('location: index.php');
                }
        }

?>


