<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <!-- Indispensable pour le responsive sur mobile -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SITE SECURISE</title>
    <link rel="stylesheet" href="/static/css/index.css">
</head>
<body>

    <?php require('tete.php'); ?>

    <main class="container">
        <h1>CONNEXION</h1>
        
        <form action="login.php" method="post" class="login-form">
            <input type="text" id="login" name="login" placeholder="Votre login" required>
            <input type="password" id="pwd" name="pwd" placeholder="Votre mot de passe" required> 
            <input type="submit" value="Soumettre" id="BtnSub">
        </form>

        <a href="creer_compte.php" class="compte">Je n'ai pas de compte : Créer un compte</a>
    </main>
            
    <?php require('pied.php'); ?>
    <script src="./static/js/index.js"></script>
</body>
</html>