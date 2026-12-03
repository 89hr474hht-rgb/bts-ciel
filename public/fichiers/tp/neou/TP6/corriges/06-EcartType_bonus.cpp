#include <iostream>
#include <cmath>            // pour sqrt()

#define NOMBRE_RELEVE 12

// Bonus : l'écart-type annoncé dans la présentation du TP
int main()
{
    float tab_tc[NOMBRE_RELEVE] = {0};
    float somme = 0.0;
    float moyenne = 0.0;
    float sommeCarres = 0.0;   // somme des (t - moyenne)²
    float ecartType = 0.0;

    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        std::cout << "Température du mois " << i + 1 << " (°C) : ";
        std::cin >> tab_tc[i];
        somme = somme + tab_tc[i];
    }
    moyenne = somme / NOMBRE_RELEVE;

    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        sommeCarres = sommeCarres + (tab_tc[i] - moyenne) * (tab_tc[i] - moyenne);
    }
    ecartType = std::sqrt(sommeCarres / NOMBRE_RELEVE);

    std::cout << std::endl << "Moyenne : " << moyenne << " °C" << std::endl;
    std::cout << "Écart-type : " << ecartType << " °C" << std::endl;
    return 0;
}
