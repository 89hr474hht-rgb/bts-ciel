<!DOCTYPE html>

<HTML lang="fr">
	<HEAD>
		<TITLE>SITE EN PHP</TITLE>
		<meta charset="UTF-8">
		<link rel="stylesheet" type="text/css" href="./static/css/index.css">
	</HEAD>
	<h1>Creer un compte</h1>
	<body background="./static/images/fond.jpg">
            <?php require('tete.php'); ?>
            <form action="creation_compte.php" method="POST" onsubmit="return valider()">
            	<input type="text" id="login" name="login" required placeHolder="Votre login souhaite" />
                <input type="text" id="pwd" name="pwd" required placeHolder="Votre mot de passe souhaite" />
                <input type="submit" value="Soumettre" id="BtnSub">
            </form>

            <a href="/index.php"><label class="compte">J'ai deja un compte : Me connecter</label></a>

            <script type="text/javascript" src="./static/js/index.js"></script>

            <?php require('pied.php'); ?>
	</body>
</html>
