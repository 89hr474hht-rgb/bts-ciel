// Scanne l'etat des capteurs barriere, voiture et gyro
setInterval(sendGetRequest, 1000);

// Desactive les boutons de commande
function setEnableBtn() {
  document.getElementById("btn_open").disabled = true;
  document.getElementById("btn_close").disabled = true;
  document.getElementById("btn_switchon").disabled = true;
  document.getElementById("btn_switchoff").disabled = true;
  console.log("Boutons verrouillés.");
}

//
function setDisabledBtn() {
  document.getElementById("btn_open").disabled = false;
  document.getElementById("btn_close").disabled = false;
  document.getElementById("btn_switchon").disabled = false;
  document.getElementById("btn_switchoff").disabled = false;
  console.log("Boutons réactivés.");
}

document.getElementById("pres_voiture").style.visibility = "hidden";

function testEtat(E1,E2) {
  if (E1) {
    document.getElementById("etat_barriere").src="static/images/barriere_fermee.png";
    console.log("Barriere fermee");
  }
  if (E1) {
    document.getElementById("etat_barriere").src="static/images/barriere_ouverte.png";
    console.log("Barriere ouverte");
  }
  if (E1) {
    document.getElementById("pres_voiture").style.visibility = "visible";
    console.log("Presence voiture");
  } else {
    document.getElementById("pres_voiture").style.visibility = "hidden";
    console.log("Absence voiture");
  }

  if (E2) {
    document.getElementById("etat_gyro").src="static/images/gyro_allume.png";
    console.log("Gyro allume");
  } else {
    document.getElementById("etat_gyro").src="static/images/gyro_eteint.png";
    console.log("Gyro eteint");
  }
}