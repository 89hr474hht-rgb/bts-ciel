#!/bin/bash
# Q1 et Q2 : lire file.txt ligne par ligne, puis mot par mot.

echo "=== Ligne par ligne (while read)"
while read line; do
   echo "${line}"
done < file.txt

echo "=== Mot par mot (for), IFS par défaut"
for word in $(cat file.txt); do
   echo "${word}"
done

echo "=== Mot par mot (for), IFS=\$':\\n' (Q2)"
oldIFS=${IFS}
IFS=$':\n'
for word in $(cat file.txt); do
   echo "${word}"
done
IFS=${oldIFS}
