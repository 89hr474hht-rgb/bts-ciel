#!/usr/bin/bash
# Q4 : même résultat, mais en lisant ligne par ligne et en découpant avec cut.

#----------
# VARIABLES
#----------
user=
uid=
#---TABLEAUX
declare -A users        # users[uid]=user où $uid ≥ 1000
declare -A users_system # users_system[uid]=user où $uid<1000

#---------------
# CODE PRINCIPAL
#---------------
while read line; do
   user=$(echo "${line}" | cut -d':' -f1) # champ 1 : le nom du compte
   uid=$(echo "${line}" | cut -d':' -f3)  # champ 3 : l'UID
   if (( uid < 1000 )); then
      users_system["${uid}"]="${user}"
   else
      users["${uid}"]="${user}"
   fi
done < file.txt

#---AFFICHAGE DU TRAITEMENT
echo
echo "Comptes système"
echo "--------------------------------"
for i in ${users_system[@]}; do echo ${i}; done
echo
echo "Comptes utilisateur"
echo "--------------------------------"
for i in ${users[@]}; do echo ${i}; done
