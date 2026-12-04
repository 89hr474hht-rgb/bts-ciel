<?php
	// login.php : corrigé proposé par le site (pas un corrigé du prof)
	// Reçoit le formulaire de index.php (méthode POST) et vérifie le login et le mot de passe dans la base.
	try	// si une erreur survient dans ce bloc, on saute directement au catch
	{
		// Charge les paramètres de connexion : $dsn (hôte, port, base, utilisateur, mot de passe)
		require('acces_base.php');
		// Se connecte au serveur MySQL avec l'objet PDO
		$conn = new PDO($dsn);
		// Toute erreur SQL déclenchera une exception PDOException (attrapée par le catch)
		$conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
		if($conn)	// la connexion est ouverte
		{
			// Récupère ce que l'utilisateur a tapé dans le formulaire
			$login = $_POST["login"];
			$pwd = $_POST["pwd"];
			// Requête : la ligne de la table logs dont le login est celui tapé.
			// Le ? est remplacé par la valeur donnée à execute : le login n'est jamais collé dans le SQL (pas d'injection).
			$sql = "SELECT * FROM logs WHERE login = ?;";
			// Prépare la requête, puis l'exécute avec le login
			$results = $conn->prepare($sql);
			$results->execute(array($login));
			// Récupère toutes les lignes trouvées dans un tableau ; chaque ligne est un tableau associatif (id, login, mot_passe)
			$res = $results->fetchAll(PDO::FETCH_ASSOC);

			// Aucune ligne (login inconnu) ou mot de passe différent : page d'erreur
			if(empty($res) || $res[0]["mot_passe"] !== $pwd) {
				header('location: login_inconnu.php');
			}
			else {
				// la session debute !!
				session_start();
				// Mémorise l'identifiant de session : redir.php le vérifie sur chaque page protégée
				$_SESSION["id"] = session_id();
				// Mémorise le login, affiché par meteo.php
				$_SESSION["login"] = $_POST["login"];
				// Envoie le navigateur vers la page météo
				header('location: meteo.php');
			}
		}
	}
	catch (PDOException $e)	// erreur de connexion ou de requête
	{
		// Affiche le message d'erreur (en vrai, on afficherait un message neutre)
		echo $e->getMessage();
	}
?>
