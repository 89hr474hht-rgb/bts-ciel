#include <iostream>

// Convertit une température : choix lu au clavier, puis if...else
int main()
{
    char choix = ' ';            // type de conversion choisi
    float temperature = 0.0;     // température à convertir
    float resultat = 0.0;        // température convertie

    // Menu
    std::cout << "CONVERTISSEUR DE TEMPÉRATURES" << std::endl;
    std::cout << "1 - Conversion Celsius -> Fahrenheit" << std::endl;
    std::cout << "2 - Conversion Celsius -> Kelvin" << std::endl;
    std::cout << "3 - Conversion Fahrenheit -> Celsius" << std::endl;
    std::cout << "4 - Conversion Fahrenheit -> Kelvin" << std::endl;
    std::cout << "5 - Conversion Kelvin -> Celsius" << std::endl;
    std::cout << "6 - Conversion Kelvin -> Fahrenheit" << std::endl;
    std::cout << "Q - Quitter" << std::endl;
    std::cout << "Entrez votre choix : ";
    std::cin >> choix;

    if (choix == 'q' || choix == 'Q')    // Quitter
    {
        std::cout << "Au revoir" << std::endl;
        return 0;
    }
    // Un choix hors de '1'...'6' arrête le programme
    if (choix < '1' || choix > '6')
    {
        std::cout << "Choix non valide" << std::endl;
        return 1;
    }

    std::cout << "Température à convertir : ";
    if (!(std::cin >> temperature))      // lettres au lieu d'un nombre : la lecture échoue
    {
        std::cout << "Température non valide" << std::endl;
        return 1;
    }

    if (choix == '1')
    {
        resultat = 1.8 * temperature + 32;
        std::cout << "Résultat : " << resultat << " °F" << std::endl;
    }
    else if (choix == '2')
    {
        resultat = temperature + 273.15;
        std::cout << "Résultat : " << resultat << " K" << std::endl;
    }
    else if (choix == '3')
    {
        resultat = (temperature - 32) / 1.8;
        std::cout << "Résultat : " << resultat << " °C" << std::endl;
    }
    else if (choix == '4')
    {
        resultat = (temperature - 32) / 1.8 + 273.15;
        std::cout << "Résultat : " << resultat << " K" << std::endl;
    }
    else if (choix == '5')
    {
        resultat = temperature - 273.15;
        std::cout << "Résultat : " << resultat << " °C" << std::endl;
    }
    else                         // il ne reste que '6'
    {
        resultat = 1.8 * (temperature - 273.15) + 32;
        std::cout << "Résultat : " << resultat << " °F" << std::endl;
    }
    return 0;
}
