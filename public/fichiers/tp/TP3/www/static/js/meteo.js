
// 1- Pour le calendrier
// ---------------------


var date = new Date();
//var tabJour = ["dimanche", "lundi"...;
//var tabMois = ["janvier", ....;

// pour afficher la date dans la balise
function afficherDate() {
	var myDate = date.getDay();
	var b = document.getElementById("p1");
	b.innerHTML = myDate;
}

// Pour appeler la fonction affichage() la première fois (100ms après le chargement de la page)
//setTimeout(,100);

// Pour appeler la fonction affichage() régulièrement
//setInterval();

// fin calendrier
// --------------







// 2-pour image de Chelles
// -----------------------

var tab = new Array(5);
var indice_img = 0;

// on initialise le tableau par une boucle
for(let i = 0; i < 5; i++) {
	tab[i] = "static/";
}

// pour changer l'image de Chelles
function changer() {
	document.getElementById("image2").src = tab[indice_img];
}

// pour automatiser l'appel à changer()
//setInterval();

// fin Chelles
// -----------


