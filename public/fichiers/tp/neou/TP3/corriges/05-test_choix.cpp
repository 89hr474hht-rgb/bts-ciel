#include <iostream>

// Affiche le menu puis teste le choix avec switch...case
int main()
{
    char choix = ' ';    // choix de l'utilisateur, un seul caractère

    std::cout << "CONVERTISSEUR DE TEMPÉRATURES" << std::endl;
    std::cout << "1 : Convertisseur Celsius    -> Fahrenheit" << std::endl;
    std::cout << "2 : Convertisseur Fahrenheit -> Celsius" << std::endl;
    std::cout << "3 : Convertisseur Celsius    -> Kelvin" << std::endl;
    std::cout << "4 : Convertisseur Kelvin     -> Celsius" << std::endl;
    std::cout << "5 : Convertisseur Kelvin     -> Fahrenheit" << std::endl;
    std::cout << "6 : Convertisseur Fahrenheit -> Kelvin" << std::endl;
    std::cout << "Entrez votre choix (entre 1 à 6) : ";
    std::cin >> choix;

    switch (choix)
    {
        case '1':                       // le caractère '1', pas le nombre 1
            std::cout << "Choix un" << std::endl;
            break;                      // sans break, on continue dans le cas suivant
        case '2':
            std::cout << "Choix deux" << std::endl;
            break;
        case '3':
            std::cout << "Choix trois" << std::endl;
            break;
        case '4':
            std::cout << "Choix quatre" << std::endl;
            break;
        case '5':
            std::cout << "Choix cinq" << std::endl;
            break;
        case '6':
            std::cout << "Choix six" << std::endl;
            break;
        default:                        // tous les autres caractères
            std::cout << "Choix non valide" << std::endl;
            break;
    }
    return 0;
}
