#include <iostream>

#define AGE_MINI 10                   // interdit aux moins de 10 ans
#define AGE_MAXI 70                   // interdit aux plus de 70 ans

int main()
{
    int age = 0;                      // âge de la personne
    std::cout << "Entrez votre age : ";
    std::cin >> age;
    if (age >= AGE_MINI)              // assez grand ?
    {
        if (age <= AGE_MAXI)          // pas trop âgé ?
        {
            std::cout << "Accès autorisé\n";
        }
        else
        {
            std::cout << "Accès interdit aux plus de 70 ans\n";
        }
    }
    else
    {
        std::cout << "Accès interdit aux moins de 10 ans\n";
    }
    return 0;
}
