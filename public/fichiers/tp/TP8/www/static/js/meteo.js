var tab = new Array(5);
// on initialise le tableau par une boucle
var ind = 0;

for(let i = 0; i < 5; i++) {
	tab[i] = "static/images/chelles" + i.toString() + ".jpg";
}

function changer() {
	var im = document.getElementById("image2");
	im.src = tab[++ind];
	if(ind == 4) {
		ind = 0;
	}
}

setInterval(changer, 1000);

var date = new Date();
var tabJour = ["Dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
var tabMois = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
function afficherDate() {
	minutes = date.getMinutes();
	if(minutes < 10) {
		minutes = "0" + minutes;
	}
	var myDate = tabJour[date.getDay()] + " " + date.getDate() + " " + tabMois[date.getMonth()] + " " + date.getFullYear() + " à " + date.getHours() + " h " + minutes;
	var b = document.getElementById("date");
	b.innerHTML = myDate;
}

setTimeout(afficherDate, 500);
setInterval(afficherDate, 30000);

var ind_img = 1;
function changer_logo() {
	var lg = document.getElementById("image1");
	ind_img++;
	var indice = ind_img%3 + 1;
	lg.src = "static/images/logo" + indice.toString() + ".gif";
}
