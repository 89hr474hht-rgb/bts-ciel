#include <iostream>

int main()
{
    int age = 0;                      // Déclare la variable age
    std::cout << "Entrez votre age : ";
    std::cin >> age;
    if (age > 10)                     // strictement supérieur à 10
    {
        std::cout << "Accès autorisé\n";
    }
    return 0;
}
