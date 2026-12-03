#include <iostream>

// Convertit une température selon le choix de l'utilisateur
int main()
{
    char choix = ' ';          // choix de l'utilisateur, un seul caractère
    float temperature = 0.0;   // température à convertir
    float resultat = 0.0;      // température convertie

    std::cout << "CONVERTISSEUR DE TEMPÉRATURES" << std::endl;
    std::cout << "1 : Convertisseur Celsius    -> Fahrenheit" << std::endl;
    std::cout << "2 : Convertisseur Fahrenheit -> Celsius" << std::endl;
    std::cout << "3 : Convertisseur Celsius    -> Kelvin" << std::endl;
    std::cout << "4 : Convertisseur Kelvin     -> Celsius" << std::endl;
    std::cout << "5 : Convertisseur Kelvin     -> Fahrenheit" << std::endl;
    std::cout << "6 : Convertisseur Fahrenheit -> Kelvin" << std::endl;
    std::cout << "Entrez votre choix (entre 1 à 6) : ";
    std::cin >> choix;
    std::cout << "Entrez la température à convertir : ";
    std::cin >> temperature;

    switch (choix)
    {
        case '1':                                     // Celsius -> Fahrenheit
            resultat = 1.8 * temperature + 32;
            std::cout << temperature << " °C = " << resultat << " °F" << std::endl;
            break;
        case '2':                                     // Fahrenheit -> Celsius
            resultat = (temperature - 32) / 1.8;
            std::cout << temperature << " °F = " << resultat << " °C" << std::endl;
            break;
        case '3':                                     // Celsius -> Kelvin
            resultat = temperature + 273.15;
            std::cout << temperature << " °C = " << resultat << " K" << std::endl;
            break;
        case '4':                                     // Kelvin -> Celsius
            resultat = temperature - 273.15;
            std::cout << temperature << " K = " << resultat << " °C" << std::endl;
            break;
        case '5':                                     // Kelvin -> Fahrenheit
            resultat = 1.8 * (temperature - 273.15) + 32;
            std::cout << temperature << " K = " << resultat << " °F" << std::endl;
            break;
        case '6':                                     // Fahrenheit -> Kelvin
            resultat = (temperature - 32) / 1.8 + 273.15;
            std::cout << temperature << " °F = " << resultat << " K" << std::endl;
            break;
        default:
            std::cout << "Choix non valide" << std::endl;
            break;
    }
    return 0;
}
