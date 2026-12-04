
<?php
	try
	{
		require('acces_base.php');
		$conn = new PDO($dsn);
		$conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
		if($conn)
		{
			$login = $_POST["login"];
			$pwd = $_POST["pwd"];
			$sql = "";
			$results = $conn->prepare($sql);
			$results->execute();
			$res = $results->fetchAll(PDO::FETCH_ASSOC);

			// remplr la condition !
			if(........)) {
				header('location: login_inconnu.php');
			}
			else {
				// la session debute !!
				session_start();
				$_SESSION["id"] = session_id();
				$_SESSION["login"] = $_POST["login"];
				header('location: meteo.php');
			}
		}
	}
	catch (PDOException $e)
	{
		echo $e->getMessage();
	}
?>



