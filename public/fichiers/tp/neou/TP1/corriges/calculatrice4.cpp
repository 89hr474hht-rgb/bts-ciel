#include <iostream>
#include <string>

// Calculatrice : gère les opérateurs +, -, * et /
int main()
{
    float val1 = 0.0;                 // première valeur
    std::string operateur = "";       // opérateur saisi
    float val2 = 0.0;                 // deuxième valeur
    float resultat = 0.0;             // résultat du calcul

    std::cout << "Entrer le calcul à effectuer : ";
    std::cin >> val1 >> operateur >> val2;

    if (operateur == "+")
    {
        resultat = val1 + val2;
    }
    else if (operateur == "-")
    {
        resultat = val1 - val2;
    }
    else if (operateur == "*")
    {
        resultat = val1 * val2;
    }
    else if (operateur == "/")
    {
        resultat = val1 / val2;
    }
    else
    {
        std::cout << "Erreur : opérateur inconnu" << std::endl;
        return -1;                    // le shell affichera 255
    }
    std::cout << "Résultat : " << resultat << std::endl;
    return 0;
}
