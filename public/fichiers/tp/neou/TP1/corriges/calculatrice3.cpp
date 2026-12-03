#include <iostream>
#include <string>

// Lit un calcul sur une seule ligne, par exemple : 15.6 + 7.3
int main()
{
    float val1 = 0.0;                 // première valeur
    std::string operateur = "";       // opérateur saisi
    float val2 = 0.0;                 // deuxième valeur

    std::cout << "Entrer le calcul à effectuer : ";
    std::cin >> val1 >> operateur >> val2;
    std::cout << "val1      : " << val1 << std::endl;
    std::cout << "operateur : " << operateur << std::endl;
    std::cout << "val2      : " << val2 << std::endl;
    std::cout << "Résultat  : " << val1 + val2 << std::endl;
    return 0;
}
