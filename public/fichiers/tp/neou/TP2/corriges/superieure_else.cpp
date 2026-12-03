#include <iostream>

int main()
{
    int age = 0;                      // Déclare la variable age
    std::cout << "Entrez votre age : ";
    std::cin >> age;
    if (age > 10)                     // Teste la valeur contenue dans la variable age
    {
        std::cout << "Accès autorisé\n";
    }
    else                              // Sinon
    {
        std::cout << "Accès interdit\n";
    }
    return 0;
}
