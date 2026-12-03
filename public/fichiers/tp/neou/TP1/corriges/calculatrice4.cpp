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
    if (!(std::cin >> val1 >> operateur >> val2))   // une lettre à la place d'un nombre
    {
        std::cout << "Erreur : saisie non valide" << std::endl;
        return -1;
    }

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
        if (val2 == 0)                // diviser par 0 n'a pas de sens : pas de calcul
        {
            std::cout << "Erreur : division par zéro" << std::endl;
            return -1;
        }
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
