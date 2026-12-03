#include <iostream>

// Additionne deux nombres saisis au clavier
int main()
{
    float val1 = 0.0;       // première valeur
    float val2 = 0.0;       // deuxième valeur
    float resultat = 0.0;   // somme des deux valeurs

    std::cout << "Saisir la première valeur : ";
    std::cin >> val1;
    std::cout << "Saisir la deuxième valeur : ";
    std::cin >> val2;
    resultat = val1 + val2;
    std::cout << "Résultat : " << resultat << std::endl;
    return 0;
}
