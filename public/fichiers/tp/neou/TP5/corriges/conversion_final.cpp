#include <iostream>

// ---------- Fonctions de conversion ----------
float convertirCF(float tc)      // Celsius -> Fahrenheit
{
    return 1.8 * tc + 32;
}

float convertirCK(float tc)      // Celsius -> Kelvin
{
    return tc + 273.15;
}

float convertirFC(float tf)      // Fahrenheit -> Celsius
{
    return (tf - 32) / 1.8;
}

float convertirKC(float tk)      // Kelvin -> Celsius
{
    return tk - 273.15;
}

float convertirKF(float tk)      // Kelvin -> Fahrenheit
{
    return 1.8 * (tk - 273.15) + 32;
}

float convertirFK(float tf)      // Fahrenheit -> Kelvin
{
    return (tf - 32) / 1.8 + 273.15;
}

// ---------- Affichage du menu ----------
void afficherMenu()
{
    std::cout << std::endl << "CONVERTISSEUR DE TEMPÉRATURES" << std::endl;
    std::cout << "1 - Conversion Celsius -> Fahrenheit" << std::endl;
    std::cout << "2 - Conversion Celsius -> Kelvin" << std::endl;
    std::cout << "3 - Conversion Fahrenheit -> Celsius" << std::endl;
    std::cout << "4 - Conversion Fahrenheit -> Kelvin" << std::endl;
    std::cout << "5 - Conversion Kelvin -> Celsius" << std::endl;
    std::cout << "6 - Conversion Kelvin -> Fahrenheit" << std::endl;
    std::cout << "Q - Quitter" << std::endl;
    std::cout << "Entrez votre choix : ";
}

// ---------- Programme principal ----------
int main()
{
    char choix = ' ';            // type de conversion choisi
    float temperature = 0.0;     // température à convertir
    bool temperatureLue = true;  // faux si la saisie n'était pas un nombre

    do
    {
        afficherMenu();
        if (!(std::cin >> choix))
        {
            choix = 'q';             // plus rien à lire (Ctrl+D) : on quitte comme avec q
        }
        temperatureLue = true;
        if (choix >= '1' && choix <= '6')
        {
            std::cout << "Température à convertir : ";
            if (!(std::cin >> temperature))      // lettres au lieu d'un nombre : cin est en échec
            {
                std::cin.clear();                // 1. cin peut de nouveau lire
                std::cin.ignore(1000, '\n');     // 2. jette le reste de la ligne tapée
                std::cout << "Température non valide : tape un nombre" << std::endl;
                temperatureLue = false;          // pas de conversion, retour au menu
            }
        }
        if (temperatureLue)
        {
            switch (choix)
            {
                case '1': std::cout << convertirCF(temperature) << " °F" << std::endl; break;
                case '2': std::cout << convertirCK(temperature) << " K"  << std::endl; break;
                case '3': std::cout << convertirFC(temperature) << " °C" << std::endl; break;
                case '4': std::cout << convertirFK(temperature) << " K"  << std::endl; break;
                case '5': std::cout << convertirKC(temperature) << " °C" << std::endl; break;
                case '6': std::cout << convertirKF(temperature) << " °F" << std::endl; break;
                case 'q':
                case 'Q': std::cout << "Au revoir" << std::endl; break;
                default:  std::cout << "Choix non valide" << std::endl; break;
            }
        }
    } while (choix != 'q' && choix != 'Q');

    return 0;
}
