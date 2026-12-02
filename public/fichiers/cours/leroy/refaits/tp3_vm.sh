#!/bin/bash
# ============================================================================
#  Préparation de la VM Debian pour refaire le TP3 (BTS CIEL)
#
#  sudo bash tp3_vm.sh preparer   -> crée l'utilisateur "eleve" (avec Public)
#                                   et ton dossier ~/tp (TP3a parties III et IV)
#  sudo bash tp3_vm.sh labo       -> recrée la situation de la partie V du TP3a
#                                   (toto, titi, truc...) et exécute les commandes
#                                   de toto pour VÉRIFIER tes réponses
#  sudo bash tp3_vm.sh nettoyer   -> supprime le labo (toto, titi, truc, chose, tata)
#
#  Les comptes créés ici n'ont PAS de mot de passe (connexion impossible) :
#  ils servent seulement d'exemples.
# ============================================================================
set -u
[ "$(id -u)" -eq 0 ] || { echo "Lance-moi avec sudo : sudo bash $0 ${1:-}"; exit 1; }
MOI="${SUDO_USER:-me}"
HOME_MOI=$(getent passwd "$MOI" | cut -d: -f6)
LABO=/srv/tp3-labo

creer_user() {   # creer_user <login> [groupe_principal]
  id "$1" &>/dev/null && return
  if [ -n "${2:-}" ]; then
    adduser --quiet --disabled-password --comment "" --ingroup "$2" "$1" 2>/dev/null \
      || adduser --quiet --disabled-password --gecos "" --ingroup "$2" "$1"
  else
    adduser --quiet --disabled-password --comment "" "$1" 2>/dev/null \
      || adduser --quiet --disabled-password --gecos "" "$1"
  fi
}

preparer() {
  creer_user eleve
  mkdir -p /home/eleve/Public
  echo "Fichier public d'eleve" > /home/eleve/Public/lisezmoi.txt
  echo "Un autre fichier"       > /home/eleve/Public/notes.txt
  chown -R eleve:eleve /home/eleve/Public
  chmod 755 /home/eleve /home/eleve/Public     # pour que "ls ~eleve/Public" marche (Q17)
  chmod 644 /home/eleve/Public/*

  mkdir -p "$HOME_MOI/tp"
  [ -e "$HOME_MOI/tp/essai1.txt" ] || echo "essai 1" > "$HOME_MOI/tp/essai1.txt"
  [ -e "$HOME_MOI/tp/essai2.txt" ] || echo "essai 2" > "$HOME_MOI/tp/essai2.txt"
  chown -R "$MOI": "$HOME_MOI/tp"

  echo "OK : utilisateur 'eleve' (avec ~eleve/Public) et dossier $HOME_MOI/tp prêts."
  echo "Pense aussi à donner un mot de passe à root pour pouvoir utiliser 'su' :"
  echo "    sudo passwd root"
}

labo() {
  getent group chose >/dev/null || addgroup --quiet chose
  getent group tata  >/dev/null || addgroup --quiet tata
  creer_user titi            # crée aussi le groupe titi
  creer_user truc
  creer_user toto users      # toto : groupe principal "users"

  rm -rf "$LABO"; mkdir -p "$LABO/rep1"; cd "$LABO" || exit 1
  mk() { printf '%s\n' "contenu de $1" > "$1"; chown "$2" "$1"; chmod "$3" "$1"; }
  mk fic1      truc:chose 0357   # --wxr-xrwx
  mk fic2      titi:tata  0652   # -rw-r-x-w-
  mk fic3      truc:chose 0740   # -rwxr-----
  mk fic4      toto:titi  0444   # -r--r--r--
  mk fic5      titi:chose 0762   # -rwxrw--w-
  mk fic6      titi:titi  0765   # -rwxrw-r-x
  mk fic7      titi:chose 0666   # -rw-rw-rw-
  mk rep1/fic8 toto:users 0765   # -rwxrw-r-x
  chown titi:users "$LABO/rep1"; chmod 0757 "$LABO/rep1"   # drwxr-xrwx
  chown titi:users "$LABO";      chmod 0575 "$LABO"        # dr-xrwxr-x

  echo "===== AVANT (vu par toto, umask 0023) ====="
  ls -al "$LABO" "$LABO/rep1/fic8"
  echo
  echo "===== Commandes tapées par toto ====="
  sudo -u toto bash -c '
    umask 0023; cd '"$LABO"'
    for c in "cp -f fic1 fic2" "mv -f fic3 fic4" "cat fic5   # (à la place de nano : lecture ?)" \
             "cp -f fic1 fic6" "mv -f fic7 rep1/fic8" "cp -f fic1 fic9"; do
      echo "\$ $c"; eval "$c" 2>&1 | sed "s/^/    /"
    done'
  echo
  echo "===== APRÈS : compare avec ton tableau ! ====="
  ls -l "$LABO"/fic2 "$LABO"/fic4 "$LABO"/fic5 "$LABO"/fic6 "$LABO"/rep1/fic8 "$LABO"/fic9
}

nettoyer() {
  rm -rf "$LABO"
  for u in toto titi truc; do id "$u" &>/dev/null && deluser --quiet --remove-home "$u"; done
  for g in chose tata titi; do getent group "$g" >/dev/null && delgroup --quiet "$g" 2>/dev/null; done
  echo "Labo supprimé (l'utilisateur 'eleve' est conservé ; pour l'enlever : sudo deluser --remove-home eleve)."
}

case "${1:-}" in
  preparer) preparer ;;
  labo)     labo ;;
  nettoyer) nettoyer ;;
  *) echo "Usage : sudo bash $0 preparer | labo | nettoyer"; exit 1 ;;
esac
