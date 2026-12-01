function valider() {
    var log = document.getElementById("login");
    var mdp = document.getElementById("pwd");
    
    var regex = /^[a-zA-Z0-9_]+$/;

    if (!regex.test(log.value) || !regex.test(mdp.value)) {
        alert("Veuillez entrer un login/mot de passe correct, SVP (uniquement lettres, chiffres et _)"); 
        return false; 
    } else {
        return true; 
    }
}