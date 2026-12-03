#include <iostream>

// Fonction principale
int main()
{
    float valeur = 0.0;    // valeur saisie par l'utilisateur

    std::cout << "Saisissez une valeur : ";
    std::cin >> valeur;
    std::cout << "La valeur saisie est : " << valeur << std::endl;
    return 0;
}
