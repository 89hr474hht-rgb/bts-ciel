var xhr = new XMLHttpRequest(),
  method = "POST",
  url = "mesures.php";

function mesurer() {
	xhr.open(method, url, true);
	xhr.onreadystatechange = function () {
	  if (xhr.readyState === 4 && xhr.status === 200) {
	    console.log(xhr.responseText);
	    changeValues(xhr.responseText.split(" "));
	  }
	};
	xhr.send();
}

function changeValues(meteo) {
	var p1 = document.getElementById("p1");
	var p2 = document.getElementById("p2");
	var p3 = document.getElementById("p3");
	var p4 = document.getElementById("p4");
	p1.innerHTML = meteo[0];
	p2.innerHTML = meteo[1];
	p3.innerHTML = meteo[2];
	p4.value = meteo[3];
}
