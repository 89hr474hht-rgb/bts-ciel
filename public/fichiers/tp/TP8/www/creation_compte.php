<?php
    if(iconv_strlen($_POST['login'])>=4 AND iconv_strlen($_POST['login'])<=8 AND iconv_strlen($_POST['pwd'])>=4 AND iconv_strlen($_POST['pwd'])<=8)
    {
        try
        {
            require('acces_base.php');
            $conn = new PDO($dsn);
            $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            if($conn)
            {
                $login = $_POST["login"];
                $pwd = $_POST["pwd"];
                
                // Ecrire la requete
                $sql = "SELECT .......";
                $results = $conn->prepare($sql);
                $results->execute();
                $res = $results->fetchAll(PDO::FETCH_ASSOC);
                // si le login n'existe pas deja
                if(empty($res)) {

                    // completer la requete
                    $sql = "INSERT ........ VALUES (?,?);";
                    $results = $conn->prepare($sql);
                    $results->execute(array($login, $pwd));
                    header('location: info_compte_cree.php');
                }
                else { // sinon on redirige vers une page d'avertissement
                    header('location: login_deja_utilise.php');
                }
            }
        }
        catch (PDOException $e)
        {
            echo $e->getMessage();
        }
    }
    else {
            header('location: adv_caract_autor.php');
    }
    
?>
