#include <iostream>

// Recommence la conversion tant que l'utilisateur ne tape pas q
int main()
{
    char choix = ' ';            // type de conversion choisi
    float temperature = 0.0;     // température à convertir
    bool temperatureLue = true;  // faux si la saisie n'était pas un nombre

    do
    {
        // Menu
        std::cout << std::endl << "CONVERTISSEUR DE TEMPÉRATURES" << std::endl;
        std::cout << "1 - Conversion Celsius -> Fahrenheit" << std::endl;
        std::cout << "2 - Conversion Celsius -> Kelvin" << std::endl;
        std::cout << "3 - Conversion Fahrenheit -> Celsius" << std::endl;
        std::cout << "4 - Conversion Fahrenheit -> Kelvin" << std::endl;
        std::cout << "5 - Conversion Kelvin -> Celsius" << std::endl;
        std::cout << "6 - Conversion Kelvin -> Fahrenheit" << std::endl;
        std::cout << "Q - Quitter" << std::endl;
        std::cout << "Entrez votre choix : ";
        if (!(std::cin >> choix))    // >> saute l'Entrée restée en mémoire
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
                case '1':
                    std::cout << 1.8 * temperature + 32 << " °F" << std::endl;
                    break;
                case '2':
                    std::cout << temperature + 273.15 << " K" << std::endl;
                    break;
                case '3':
                    std::cout << (temperature - 32) / 1.8 << " °C" << std::endl;
                    break;
                case '4':
                    std::cout << (temperature - 32) / 1.8 + 273.15 << " K" << std::endl;
                    break;
                case '5':
                    std::cout << temperature - 273.15 << " °C" << std::endl;
                    break;
                case '6':
                    std::cout << 1.8 * (temperature - 273.15) + 32 << " °F" << std::endl;
                    break;
                case 'q':
                case 'Q':                    // deux cas, une seule action
                    std::cout << "Au revoir" << std::endl;
                    break;
                default:
                    std::cout << "Choix non valide" << std::endl;
                    break;
            }
        }
    } while (choix != 'q' && choix != 'Q');

    return 0;
}
