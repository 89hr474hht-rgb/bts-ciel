#!/usr/bin/bash

#----------
# VARIABLES
#----------
oldIFS=${IFS}
IFS=$':\n'
j=0
user=
uid=
#---TABLEAUX
declare -A users        # users[uid]=user où $uid ≥ 1000
declare -A users_system # users_system[uid]=user où $uid<1000

#---------------
# CODE PRINCIPAL
#---------------
for word in $(cat file.txt); do
   if (( j == 0 )); then user=${word}
   elif (( j == 2 )); then # Valeur de j qui correspond au champ UID
      uid=${word}
      if (( uid < 1000 )); then
         users_system["${uid}"]="${user}"
      else
         users["${uid}"]="${user}"
      fi
   fi
   # echo "${j}, ${word}, ${user}, ${uid}"
   ((j++))
   j=$((j % 7)) # 7 champs par ligne → Si nouvelle ligne, remise à 0 automatique
done
IFS=${oldIFS}

#---AFFICHAGE DU TRAITEMENT
echo
echo "Comptes système"
echo "--------------------------------"
for i in ${users_system[@]}; do echo ${i}; done
echo
echo "Comptes utilisateur"
echo "--------------------------------"
for i in ${users[@]}; do echo ${i}; done
