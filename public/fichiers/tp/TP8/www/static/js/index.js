

function logout() {
    document.location.href="/logout.php";
}

function valider() {
    return true;
    var log = document.getElementById("login");
    var mdp = document.getElementById("pwd");
    if(!log.value.match(/[a-zA-Z0-9_]/) || !mdp.value.match(/[a-zA-Z0-9_]/)) {
        alert("Veuillez entrer un login/mot de passe correct, SVP"); 
        return false;
    }
    else {
        return true;
    }
}
