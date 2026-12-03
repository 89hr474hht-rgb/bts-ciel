#include <iostream>

// Affiche le menu et le choix de l'utilisateur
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
    std::cout << "Vous avez choisi : " << choix << std::endl;
    return 0;
}
