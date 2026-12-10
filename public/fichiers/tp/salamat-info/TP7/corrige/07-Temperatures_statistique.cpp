// TP7 C++ : tableau de températures, statistiques (correction proposée par le site)
// Relève une température par mois pendant un an, les affiche,
// puis calcule la moyenne, la variance et l'écart-type.
#include <iostream>
#include <math.h>                   // pow() et sqrt()

#define NOMBRE_RELEVE 12            // une température par mois pendant un an

// Q2 : fonction donnée par le sujet.
// Remplit tab_temp avec n températures (°C) saisies au clavier.
void relever_temp(float *tab_temp, int n)
{
    std::cout << "Saisissez les températures relevées sur une année. \n";
    for (int i = 0; i < n; i++)
    {
        std::cout << "Relevez la température du mois " << i + 1 << " : ";
        std::cin >> tab_temp[i];
    }
}

// Q3 : affiche les nb_releve températures du tableau, une par ligne.
void afficher_temp(float *tab_temp, int nb_releve)
{
    std::cout << std::endl << "Températures relevées :" << std::endl;
    for (int i = 0; i < nb_releve; i++)
    {
        std::cout << "Mois " << i + 1 << " : " << tab_temp[i] << " °C" << std::endl;
    }
}

// Q4 : renvoie la moyenne des n valeurs du tableau.
float calculer_moy(float *tab_donnee, int n)
{
    float somme = 0.0;              // somme des valeurs, part de 0
    for (int i = 0; i < n; i++)
    {
        somme = somme + tab_donnee[i];
    }
    return somme / n;
}

// Q5 : renvoie la variance des nb valeurs du tableau
// (moyenne des carrés des écarts à la moyenne).
float calculer_variance(float *tab_donnee, int nb)
{
    float moyenne = calculer_moy(tab_donnee, nb);   // calculée une seule fois
    float somme = 0.0;                              // somme des carrés des écarts
    for (int i = 0; i < nb; i++)
    {
        somme = somme + pow(tab_donnee[i] - moyenne, 2);
    }
    return somme / nb;
}

// Q6 : renvoie l'écart-type des n valeurs du tableau (racine de la variance).
// calculer_variance() appelle elle-même calculer_moy() : la moyenne est donc
// calculée sans la recalculer ici.
float calculer_ecart_type(float *tab_donnee, int n)
{
    return sqrt(calculer_variance(tab_donnee, n));
}

int main()
{
    float tab_tc[NOMBRE_RELEVE];    // températures relevées en °C
    float moyenne = 0.0;
    float variance = 0.0;
    float ecart_type = 0.0;

    // Q2 : relevé des températures
    relever_temp(tab_tc, NOMBRE_RELEVE);

    // Q3 : affichage
    afficher_temp(tab_tc, NOMBRE_RELEVE);

    // Q4 à Q6 : statistiques
    moyenne = calculer_moy(tab_tc, NOMBRE_RELEVE);
    variance = calculer_variance(tab_tc, NOMBRE_RELEVE);
    ecart_type = calculer_ecart_type(tab_tc, NOMBRE_RELEVE);

    std::cout << "Température moyenne : " << moyenne << " °C" << std::endl;
    std::cout << "Variance : " << variance << " °C²" << std::endl;
    std::cout << "Écart-type : " << ecart_type << " °C" << std::endl;
    return 0;
}
