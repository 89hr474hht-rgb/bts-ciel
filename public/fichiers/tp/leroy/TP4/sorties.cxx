// sorties.cxx : reconstitué à partir de l'exécutable "sorties" fourni
// Écrit 2 lignes sur la sortie standard et 2 sur la sortie d'erreur, en alternant.
// Compilation dans la VM Debian :  g++ sorties.cxx -o sorties
#include <iostream>
using namespace std;

int main()
{
    cout << "Ce texte a été écrit sur la sortie standard" << endl;
    cerr << "Ce texte a été écrit sur la sortie d'erreur" << endl;
    cout << "Ce texte a été écrit sur la sortie standard" << endl;
    cerr << "Ce texte a été écrit sur la sortie d'erreur" << endl;
    return 0;
}
