#!/usr/bin/bash
# manage_db.sh : outil de gestion d'une base SQLite de comptes et de groupes
# Corrigé proposé du TP5b de J.-M. Leroy (questions Q5 à Q16), non officiel.
# Tables : groupes, comptes, comptes_groupes (noms du code du sujet).
# Lancer depuis le dossier qui contient groupes.csv et comptes.csv.

#----------
#VARIABLES
#----------
db_name="comptes.db"

#--------------------
#CHEMINS PARTICULIERS
#--------------------
work_dir=.

#----------
#FONCTIONS
#----------
#---Affiche un message en couleur.
echoc()
{
   local color
   case ${1} in
      v) color=\\e[92m;; # affiche le message en vert
      j) color=\\e[93m;; # affiche le message en jaune
      r) color=\\e[91m;; # affiche le message en rouge
      *) color=\\e[39m;
   esac

   echo -e "${color}${2}\\e[39m"
}

#---MENUS
# Menu principal
menu_principal()
{
   local answer OK

   while true; do
      clear
      echo
      echoc j "MENU PRINCIPAL"
      echoc j "--------------"
      echoc v "0) Quitter"
      echoc v "1) Gérer les groupes"
      echoc v "2) Gérer les comptes utilisateurs"
      echoc v "3) Gérer la base de données dans son intégralité"

      OK=1
      while (( OK != 0 )); do
         read -p "Votre choix? " answer
         case ${answer} in
            0) OK=0; break 2;;
            1) menu_groupes; OK=0;;
            2) menu_comptes; OK=0;;
            3) menu_db; OK=0;;
            *) echoc r "Saisie incorrecte. Recommencez SVP."; echo;;
         esac
      done
   done
}

# Menu "Gérer les groupes" : seule l'option 1 est écrite (le TP ne demande pas les autres)
menu_groupes()
{
   local answer OK

   while true; do
      clear
      echo
      echoc j "MENU DE GESTION DES GROUPES"
      echoc j "---------------------------"
      echoc v "0) Revenir au menu précédent"
      echoc v "1) Lister le nom des groupes"

      OK=1
      while (( OK != 0 )); do
         read -p "Votre choix? " answer
         case ${answer} in
            0) OK=0; break 2;;
            1) list_groups; read; OK=0;;
            *) echoc r "Saisie incorrecte. Recommencez SVP."; echo;;
         esac
      done
   done
}

# Menu "Gérer les utilisateurs" : seule l'option 1 est demandée (Q14 et Q16)
menu_comptes()
{
   local answer OK

   while true; do
      clear
      echo
      echoc j "MENU DE GESTION DES COMPTES"
      echoc j "---------------------------"
      echoc v "0) Revenir au menu précédent"
      echoc v "1) Lister un utilisateur"

      OK=1
      while (( OK != 0 )); do
         read -p "Votre choix? " answer
         case ${answer} in
            0) OK=0; break 2;;
            1) list_user; read; OK=0;;
            *) echoc r "Saisie incorrecte. Recommencez SVP."; echo;;
         esac
      done
   done
}

# Menu "Gérer la base dans son ensemble" (donné par le sujet)
menu_db()
{
   local answer OK

   while true; do
      clear
      echo
      echoc j "MENU DE GESTION DE LA BASE DE DONNEES"
      echoc j "-------------------------------------"
      echoc v "0) Revenir au menu précédent"
      echoc v "1) Lister les tables"
      echoc v "2) Inspecter les valeurs d'une table particulière"
      echoc v "3) Créer une base de données vierge (supprime l'ancienne si elle existe)"
      echoc v "4) Créer une base de données de base à partir de fichiers .csv (groupes + comptes + comptes_groupes)"

      OK=1
      while (( OK != 0 )); do
         read -p "Votre choix? " answer
         case ${answer} in
            0) OK=0; break 2;;
            1) list_tables; read; OK=0;;
            2) show_values_table; read; OK=0;;
            3) create_db; echoc v "OK"; OK=0; read; break 2;;
            4) fill_db; echoc v "OK"; OK=0; read; break 2;;
            *) echoc r "Saisie incorrecte. Recommencez SVP."; echo;;
         esac
      done
   done
}

#---GESTION DE LA BASE DE DONNEES
# Q7 : crée les trois tables (supprime l'ancienne base après confirmation)
create_db()
{
   local answer OK

   echo
   echoc j "ATTENTION: La base de données précédente sera supprimée si elle existe!"
   OK=1
   while (( OK != 0 )); do
      read -p "Voulez-vous continuer [N/o]? " answer
      case ${answer} in
         ''|N|n) return 1;;
         O|o) rm -f ${work_dir}/${db_name}; OK=0;;
         *) echoc r "Saisie incorrecte. Recommencez SVP."; echo;;
      esac
   done
   sqlite3 ${work_dir}/${db_name} << EOF
CREATE TABLE "groupes" (
   "group_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT UNIQUE,
   "nom"      TEXT NOT NULL UNIQUE
);
CREATE TABLE "comptes" (
   "user_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT UNIQUE,
   "nom"     TEXT NOT NULL,
   "prenom"  TEXT NOT NULL,
   "login"   TEXT NOT NULL UNIQUE
);
CREATE TABLE "comptes_groupes" (
   "uid" INTEGER NOT NULL REFERENCES "comptes"("user_id"),
   "gid" INTEGER NOT NULL REFERENCES "groupes"("group_id"),
   PRIMARY KEY("uid", "gid")
);
EOF
   (( $? == 0 )) && echoc v "Create DB: OK" || echoc r "Create DB: KO"
}

# Remplit la base à partir des fichiers CSV (donné par le sujet)
fill_db()
{
   local i answer file OK
   #ex: tab[i]=value
   declare -A tab

   # Créer la table vierge (on s'arrête si l'utilisateur refuse)
   create_db || return 0
   echo

   # Déterminer les fichiers csv à utiliser
   i=1
   for file in $(ls *.csv); do
      tab[$i]=${file}
      (( i++ ))
   done

   if (( ${#tab[@]} == 0 )); then
      echoc r "Attention: Aucun fichier .csv n'a été trouvé !"
      echoc j "Le menu choisi ne peut donc pas continuer. Désolé"
      return 0
   fi

   echoc v "Gestion des groupes"
   echoc v "-------------------"
   echoc v "Liste des fichiers .csv trouvés:"
   echo "0) ---Passer---"
   for i in ${!tab[@]}; do
      echo "${i}) ${tab[$i]}"
   done

   echo
   OK=1
   while (( OK != 0 )); do
      echoc v "Indiquez le fichier .csv qui correspond aux groupes"
      read -p "Indice du fichier à considérer: " i
      (( i == 0 )) && break
      if (( i > 0 )) && [[ -n ${tab[$i]} ]]; then
         file=${tab[$i]}
         add_groups_csv ${file}
         OK=0
      else
         echoc r "Erreur de saisie. Recommencez SVP."
         echo
      fi
   done

   echoc v "Gestion des comptes"
   echoc v "-------------------"
   echoc v "Liste des fichiers .csv trouvés:"
   echo "0) ---Passer---"
   for i in ${!tab[@]}; do
      echo "${i}) ${tab[$i]}"
   done

   echo
   OK=1
   while (( OK != 0 )); do
      echoc v "Indiquez le fichier .csv qui correspond aux comptes"
      read -p "Indice du fichier à considérer: " i
      (( i == 0 )) && break
      if (( i > 0 )) && [[ -n ${tab[$i]} ]]; then
         file=${tab[$i]}
         add_users_csv ${file}
         OK=0
      else
         echoc r "Erreur de saisie. Recommencez SVP."
         echo
      fi
   done

   echoc v "CREATE DB CSV: OK"
}

#---GESTION DES GROUPES
# Q12 : crée un groupe (le nom est UNIQUE : sqlite3 refuse un doublon)
create_group()
#usage: create_group <nom du groupe>
{
   local group

   case $# in
      1) group=$1;;
      *) echoc r "Erreur d'utilisation de la fonction 'create_group()'"
         return 1;;
   esac

   sqlite3 ${work_dir}/${db_name} "INSERT INTO groupes(nom) VALUES('${group}');"
   (( $? == 0 )) && echoc v "Create group ${group}: OK" || echoc r "Create group ${group}: KO"
}

# Q12 : lit un fichier CSV de groupes (un nom de groupe par ligne)
add_groups_csv()
#usage: add_groups_csv <file.csv>
{
   local groups_file line

   case $# in
      1) groups_file=$1;;
      *) echoc r "Erreur d'utilisation de la fonction 'add_groups_csv()'"
         return 1;;
   esac

   while read; do
      line=$(echo ${REPLY})                          # retire les espaces autour
      [[ -z ${line} ]] && continue                   # ligne vide : on passe
      [[ "${line:0:1}" == "#" ]] && continue         # commentaire : on passe
      create_group ${line}
   done < ${groups_file}

   echoc v "Add groups from csv: OK"
}

list_groups()
{
   echo
   echoc j "Liste des groupes (nom):"
   sqlite3 ${work_dir}/${db_name} "SELECT nom FROM groupes ORDER BY nom;"
   (( $? == 0 )) && echoc v "List groups: OK" || echoc r "List groups: KO"
}

#---GESTION DES COMPTES
# Q11 et Q15 : crée un compte puis le relie à son groupe principal
create_user()
#usage: create_user <nom> <prénom> <groupe> <login>
{
   local last_name first_name group logon uid gid

   case $# in
      4) last_name=$1; first_name=$2; group=$3; logon=$4;;
      *) echoc r "Erreur d'utilisation de la fonction 'create_user()'"
         return 1;;
   esac

   sqlite3 ${work_dir}/${db_name} << EOF
INSERT INTO comptes(nom, prenom, login) VALUES('${last_name}', '${first_name}', '${logon}');
EOF
   if (( $? != 0 )); then echoc r "Create user ${logon}: KO"; return 1; fi

   # Q15 : clés primaires du compte et de son groupe, puis liaison
   uid=$(sqlite3 ${work_dir}/${db_name} "SELECT user_id FROM comptes WHERE login='${logon}';")
   gid=$(sqlite3 ${work_dir}/${db_name} "SELECT group_id FROM groupes WHERE nom='${group}';")
   if [[ -z ${gid} ]]; then
      echoc j "Create user ${logon}: OK, mais le groupe ${group} n'existe pas"
      return 1
   fi
   sqlite3 ${work_dir}/${db_name} "INSERT INTO comptes_groupes(uid, gid) VALUES(${uid}, ${gid});"
   (( $? == 0 )) && echoc v "Create user ${logon}: OK" || echoc r "Create user ${logon}: KO (groupe)"
}

# Donné par le sujet, sauf la ligne marquée CORRIGÉ
add_users_csv()
#usage:
# add_users_csv <file.csv>
#Format CSV: "<nom> <prénom>:<groupe>:<login>"
{
   #Lecture ligne par ligne où chaque ligne est stockée dans la variable ${REPLY}
   local OK users_file last_name first_name group logon line

   case $# in
      1)
         users_file=$1;;
      *)
         echoc r "Erreur d'utilisation de la fonction 'add_users_csv()'"
         return 1;;
   esac

   #Récupération des informations pour chaque compte à créer
   while read; do
      OK=0
      #CORRIGÉ : on remplace le premier espace (entre le nom et le prénom) par ':'
      #pour obtenir 4 champs séparés par ':' (le sujet écrit ${REPLY// /#})
      line=${REPLY/ /:}
      [[ -z ${line} ]] && OK=1
      line=$(echo ${line}) && [[ "${line:0:1}" == "#" ]] && OK=1
      if (( OK == 0 )); then
         last_name=$(echo "${line}" | cut -d':' -f1)
         last_name=$(echo ${last_name})
         first_name=$(echo "${line}" | cut -d':' -f2)
         first_name=$(echo ${first_name})
         group=$(echo "${line}" | cut -d':' -f3)
         group=$(echo ${group})
         logon=$(echo "${line}" | cut -d':' -f4)
         logon=$(echo ${logon})

         #Pour débogage éventuel
         #echo "nom=${last_name}, prénom=${first_name}, groupe=${group}, login=${logon}"
         #Création éventuelle du groupe affilié à un compte
         #create_group ${group}
         #Création éventuelle du compte [attention: ordre stricte (logon optionnel)]
         #@NOTE: L'ajout du compte dans son groupe principal y est effectué
         create_user ${last_name} ${first_name} ${group} ${logon}
      fi
   done < ${users_file}

   echoc v "Add users from csv: OK"
}

# Q14 et Q16 : affiche un compte (d'après son login) et ses groupes
list_user()
{
   local logon fiche

   echo
   read -p "Login de l'utilisateur (Entrée = tous)? " logon
   if [[ -z ${logon} ]]; then
      sqlite3 -header -column ${work_dir}/${db_name} "SELECT * FROM comptes;"
      (( $? == 0 )) && echoc v "List user: OK" || echoc r "List user: KO"
      return
   fi

   fiche=$(sqlite3 -line ${work_dir}/${db_name} "SELECT * FROM comptes WHERE login='${logon}';")
   if [[ -z ${fiche} ]]; then echoc r "List user ${logon}: KO (login inconnu)"; return 1; fi
   echo "${fiche}"

   echoc j "Groupes de ${logon} :"
   sqlite3 ${work_dir}/${db_name} << EOF
SELECT groupes.nom
   FROM comptes JOIN comptes_groupes ON comptes.user_id = comptes_groupes.uid
                JOIN groupes ON groupes.group_id = comptes_groupes.gid
   WHERE comptes.login = '${logon}';
EOF
   (( $? == 0 )) && echoc v "List user: OK" || echoc r "List user: KO"
}

#---GESTION DES TABLES (donné par le sujet)
_show_tables()
{
   sqlite3 ${work_dir}/${db_name} << EOF
.tables
EOF
}

list_tables()
{
   local table i
   local list=$(_show_tables)
   if [[ -z $(echo ${list[@]}) ]]; then echoc j "Désolé, il n'y a pas de table déclarée actuellement."; return; fi

   echo
   echoc j "Liste des tables (nom):"
   i=1
   for table in ${list[@]}; do
      echo "${i}) ${table}"
      (( i++ ))
   done

   echo
   echoc v "List tables: OK"
}

show_values_table()
{
   local table i j OK
   local list=$(_show_tables)
   if [[ -z $(echo ${list[@]}) ]]; then echoc j "Désolé, il n'y a pas de table déclarée actuellement."; return; fi
   #ex: tab[i]=value
   declare -A tab

   echo
   echoc j "Liste des tables (nom):"
   i=1
   echo "0) Annuler"
   for table in ${list[@]}; do
      echo "${i}) ${table}"
      tab[$i]=${table}
      (( i++ ))
   done
   OK=1
   while (( OK != 0 )); do
      read -p "Pour quelle table voulez-vous voir les valeurs? " j
      if (( j == 0 )); then return;
      elif (( j > 0 )) && (( j < i )); then
         table=${tab[$j]}
         OK=0
      else
         echoc r "Erreur de saisie. Recommencez SVP."
         echo
      fi
   done
   echo
   sqlite3 ${work_dir}/${db_name} << EOF
SELECT * FROM ${table};
EOF
   (( $? == 0 )) && echoc v "Show values table: OK" || echoc r "Show values table: KO"
}

#---------------
# CODE PRINCIPAL
#---------------
menu_principal
