#include <iostream>

#define NOMBRE_RELEVE 12    // une température par mois pendant un an

int main()
{
    float tab_tc[NOMBRE_RELEVE] = {0};   // températures relevées en °C
    float tab_tf[NOMBRE_RELEVE] = {0};   // les mêmes en °F
    float tmin = 0.0;                    // température la plus basse
    float tmax = 0.0;                    // température la plus haute
    float somme = 0.0;                   // somme des températures
    float moyenne = 0.0;                 // température moyenne

    // Q3 : saisie des 12 températures
    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        std::cout << "Température du mois " << i + 1 << " (°C) : ";
        std::cin >> tab_tc[i];
    }

    // Q3 : affichage des températures relevées
    std::cout << std::endl << "Températures relevées :" << std::endl;
    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        std::cout << "Mois " << i + 1 << " : " << tab_tc[i] << " °C" << std::endl;
    }

    // Q4 : extrémums, on part de la première case
    tmin = tab_tc[0];
    tmax = tab_tc[0];
    for (int i = 1; i < NOMBRE_RELEVE; i++)
    {
        if (tab_tc[i] < tmin)
        {
            tmin = tab_tc[i];
        }
        if (tab_tc[i] > tmax)
        {
            tmax = tab_tc[i];
        }
    }
    std::cout << "Minimum : " << tmin << " °C" << std::endl;
    std::cout << "Maximum : " << tmax << " °C" << std::endl;

    // Q5 : moyenne = somme / nombre de relevés
    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        somme = somme + tab_tc[i];
    }
    moyenne = somme / NOMBRE_RELEVE;
    std::cout << "Moyenne : " << moyenne << " °C" << std::endl;

    // Q6 : conversion en °F, stockage puis affichage
    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        tab_tf[i] = 1.8 * tab_tc[i] + 32;
    }
    std::cout << std::endl << "Températures en Fahrenheit :" << std::endl;
    for (int i = 0; i < NOMBRE_RELEVE; i++)
    {
        std::cout << "Mois " << i + 1 << " : " << tab_tf[i] << " °F" << std::endl;
    }
    return 0;
}
