<?php
	$meteo = file("meteo.txt");
	$index = rand(0,count($meteo)-1);
	$m = explode(" ",$meteo[$index]);
	printf("%s %s %s %s",$m[0],$m[1],$m[2],$m[3]);
?>
	
