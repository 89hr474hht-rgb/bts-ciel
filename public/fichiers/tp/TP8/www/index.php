<!DOCTYPE html>
<!-- index.php -->
<HTML lang="fr">
	<HEAD>
		<TITLE>SITE SECURISE</TITLE>
		<meta charset="UTF-8">
		<link rel="stylesheet" type="text/css" href="/static/css/index.css">
	</HEAD>
	
	<body background="/static/images/fond.jpg">
		<h1>CONNEXION</h1>
		<?php require('tete.php'); ?>
		<form action="login.php" method="POST" onsubmit="return valider()">
			<input type="text" id="login" name="login" required placeHolder="Votre login" />
			<input type="password" id="pwd" name="pwd" required placeHolder="Votre mot de passe" /> 
			<input type="submit" value="Soumettre" id="BtnSub">
		</form>
		<a href="/creer_compte.php"><label class="compte">Je n'ai pas de compte : Creer un compte</label></a>
            
		<?php require('pied.php'); ?>
            <script type="text/javascript" src="./static/js/index.js"> </script>
	</body>
</html>


