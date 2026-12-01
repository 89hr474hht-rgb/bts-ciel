
function valider() {
    // Récupération des données, et initialisation des constantes.
    const username = document.getElementById('login').value;
    // Initialisation des règles de sécurité - REGEX.
    const usernameregex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z\d*!]{8,}$/;
    // Test de validation
    if (!usernameregex.test(username)) {
        alert("Identifiant invalide, il contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre, et aucun caractères spéciales autre que '*', et '!'");
        return false;
    }
    // Si tout se passe bien, le code renverra true.
    return true;
}