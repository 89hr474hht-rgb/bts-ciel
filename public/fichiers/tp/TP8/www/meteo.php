<?php
	require("redir.php");
?>
<HTML lang="fr">
	<HEAD>
		<TITLE>LPO G. BACHELARD</TITLE>
		<meta charset="UTF-8">
		<link href="./static/css/meteo.css" rel="stylesheet">
	</HEAD>
	<body background="./static/images/fond.jpg" onload="mesurer()">
		<?php 
			echo("<h1>RELEVES SUR CHELLES pour " . $_SESSION["login"] . ". Bonjour " . $_SESSION["login"] . " !</h1>");
		?>
		<ul class="grandeurs-mesurees">
			<li>TEMPERATURE : <span id="p1"></span> °C</li>
			<br>
			<li>HYGROMETRIE : <span id="p2"></span> %</li>
			<br>
			<li>PRESSION : <span id="p3"></span> mB</li>
			<br>
			<li>QUALITE AIR : <progress value="0" max="100" id="p4"></progress></li>
		</ul>

		<?php
			$src = "static/images/logo" . rand(1,3) . ".gif";
			echo('<img class="image1" id="image1" src=' . $src . ' alt="logo" title="Bella e vita">');
		?>

		<br>
		<a href="https://www.chelles.fr/" target="_blank"><img class="image2" id="image2" src="static/images/chelles1.jpg" alt="Chelles" title="site Meteo France Mayotte"></a>
		<a href="https://meteofrance.com/" target="_blank"><img class="image3" src="static/images/france.jpg" alt="France" title="site Meteo France"></a>

		<img class="btn_meteo" id="btn_meteo" name="btn_meteo" src="static/images/bouton.png" onclick="mesurer()">

		<input type="button" class="button_logo" id="button_logo" value="changer le logo" src="static/images/button_logo.jpg" onclick="changer_logo()">
		<a href="logout.php"><label class="logout" id="logout">DECONNEXION</label></a>

		<div class="time">
			<p>Mesures effectuées le :</p>
			<p id="date">.......</p>
		</div>
		<div class="commentaire">
			<p> <font size="-1"><i>E.  de CECCO - BTS CIEL1 - LPO G. BACHELARD - CHELLES - FRANCE</i></font></p>
		</div>
	<script type="text/javascript" src="static/js/meteo.js"></script>
	<script type="text/javascript" src="static/js/mesures.js"></script>
	</body>
</html>


