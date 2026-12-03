#include <iostream>

// Recommence la conversion tant que l'utilisateur ne tape pas q
int main()
{
    char choix = ' ';            // type de conversion choisi
    float temperature = 0.0;     // température à convertir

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
        std::cin >> choix;           // >> saute l'Entrée restée en mémoire

        if (choix >= '1' && choix <= '6')
        {
            std::cout << "Température à convertir : ";
            std::cin >> temperature;
        }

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
    } while (choix != 'q' && choix != 'Q');

    return 0;
}
