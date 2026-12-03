#!/bin/bash
# ============================================================================
#  tp3_vm.sh : prépare une VM Debian pour refaire le TP3 (BTS CIEL, Linux)
#
#  LIS CE SCRIPT AVANT DE LE LANCER EN ROOT, SUR UNE VM AVEC UN INSTANTANÉ.
#  Il crée des comptes et des dossiers : ne le lance jamais sur ton vrai PC.
#
#  Utilisation (en root : « su - » puis la commande, ou « sudo bash … ») :
#    bash tp3_vm.sh [--simulation] [--utilisateur NOM] preparer
#        crée le compte « eleve » (avec ~eleve/Public) et ton dossier ~/tp
#        (essai1.txt, essai2.txt) pour les parties III et IV du TP3a
#    bash tp3_vm.sh [--simulation] [--utilisateur NOM] labo
#        recrée la situation de la partie V du TP3a (toto, titi, truc…) dans
#        /srv/tp3-labo et exécute les commandes de toto pour VÉRIFIER tes réponses
#    bash tp3_vm.sh [--simulation] nettoyer [labo|tout]
#        supprime ce que le script a créé : le labo seulement (par défaut),
#        ou tout (labo, compte eleve, fichiers de ~/tp créés par le script)
#
#  --simulation  : affiche ce qui serait fait, sans rien changer (pas besoin d'être root)
#  --utilisateur : ton compte (celui qui reçoit ~/tp). Par défaut : $SUDO_USER.
#                  Avec « su - », SUDO_USER est vide : donne alors --utilisateur.
#
#  Garde-fous :
#  - le script note tout ce qu'il crée dans /var/lib/tp3_vm/crees.txt ;
#  - « nettoyer » ne supprime QUE ce qui est noté dans ce fichier, après confirmation ;
#  - un compte, un groupe ou un dossier qui existait avant n'est jamais modifié ni supprimé ;
#  - les comptes créés n'ont PAS de mot de passe (connexion impossible) : ce sont des exemples.
# ============================================================================
set -euo pipefail
export PATH="$PATH:/usr/sbin:/sbin"

ETAT=/var/lib/tp3_vm              # dossier du fichier témoin
TEMOIN="$ETAT/crees.txt"          # une ligne par objet créé : « partie<TAB>type<TAB>nom »
LABO=/srv/tp3-labo
HOMES=/home                       # racine des répertoires d'accueil
SIMULATION=0
MOI=""

dire()   { printf '%s\n' "$*"; }
erreur() { printf 'Erreur : %s\n' "$*" >&2; exit 1; }

# Exécute une commande, ou l'affiche seulement en mode simulation
faire() {
  if (( SIMULATION )); then printf '[simulation] %s\n' "$*"; else "$@"; fi
}

# ---- Fichier témoin ----------------------------------------------------------
noter() {   # noter <partie> <type> <nom>
  if (( SIMULATION )); then printf '[simulation] noter « %s %s » dans %s\n' "$2" "$3" "$TEMOIN"; return 0; fi
  mkdir -p "$ETAT"; chmod 700 "$ETAT"
  printf '%s\t%s\t%s\n' "$1" "$2" "$3" >> "$TEMOIN"
}
est_note() {   # est_note <type> <nom> : vrai si le script a créé cet objet
  [[ -f "$TEMOIN" ]] && awk -F'\t' -v t="$1" -v n="$2" '$2 == t && $3 == n { trouve = 1 } END { exit !trouve }' "$TEMOIN"
}
oublier() {   # retire une ligne du témoin une fois l'objet supprimé
  (( SIMULATION )) && return 0
  local tmp; tmp=$(mktemp)
  # un dossier supprimé emporte aussi ce qu'il contenait
  awk -F'\t' -v t="$1" -v n="$2" '!($2 == t && $3 == n) && !(t == "dossier" && index($3, n "/") == 1)' "$TEMOIN" > "$tmp"
  cat "$tmp" > "$TEMOIN"; rm -f "$tmp"
}

compte_existe() { getent passwd "$1" > /dev/null; }
groupe_existe() { getent group "$1" > /dev/null; }

# ---- Création (jamais sur un objet qui existe déjà) ---------------------------
creer_groupe() {   # creer_groupe <partie> <groupe>
  if groupe_existe "$2"; then dire "Le groupe $2 existe déjà : le script n'y touche pas."; return 0; fi
  faire addgroup --quiet "$2"
  noter "$1" groupe "$2"
}
creer_compte() {   # creer_compte <partie> <login> [groupe_principal]
  local partie=$1 login=$2 groupe=${3:-}
  if compte_existe "$login"; then dire "Le compte $login existe déjà : le script n'y touche pas."; return 0; fi
  local opts=(--quiet --disabled-password)
  [[ -n "$groupe" ]] && opts+=(--ingroup "$groupe")
  # Debian 13 : --comment ; versions plus anciennes : --gecos
  if (( SIMULATION )); then
    faire adduser "${opts[@]}" --comment "" "$login"
  else
    adduser "${opts[@]}" --comment "" "$login" 2> /dev/null || adduser "${opts[@]}" --gecos "" "$login"
  fi
  noter "$partie" compte "$login"
  # adduser crée aussi le groupe personnel quand aucun groupe n'est imposé
  if [[ -z "$groupe" ]]; then noter "$partie" groupe "$login"; fi
}
creer_dossier() {   # creer_dossier <partie> <chemin> <propriétaire:groupe> <mode>
  if [[ -e "$2" || -L "$2" ]]; then dire "$2 existe déjà : le script n'y touche pas."; return 1; fi
  faire mkdir "$2"; faire chown "$3" "$2"; faire chmod "$4" "$2"
  noter "$1" dossier "$2"
}
creer_fichier() {   # creer_fichier <partie> <chemin> <propriétaire:groupe> <mode> <contenu>
  if [[ -e "$2" || -L "$2" ]]; then dire "$2 existe déjà : le script n'y touche pas."; return 0; fi
  if (( SIMULATION )); then printf '[simulation] écrire « %s » dans %s\n' "$5" "$2"
  else printf '%s\n' "$5" > "$2"; fi
  faire chown "$3" "$2"; faire chmod "$4" "$2"
  noter "$1" fichier "$2"
}

# ---- Suppression (seulement ce qui est noté, chemins vérifiés) ----------------
chemin_sur() {   # refuse les chemins vides, relatifs, trop courts ou hors des zones prévues
  local c=$1
  [[ -n "$c" && "$c" == /* && "$c" != *..* ]] || return 1
  case "$c" in
    "$LABO" | "$LABO"/*) return 0 ;;
    "$HOMES"/?*/tp | "$HOMES"/?*/tp/?* | "$HOMES"/eleve/Public | "$HOMES"/eleve/Public/?*) return 0 ;;
  esac
  return 1
}
supprimer() {   # supprimer <type> <nom>
  local type=$1 nom=$2
  est_note "$type" "$nom" || { dire "$type $nom : pas créé par ce script, conservé."; return 0; }
  case "$type" in
    compte)
      if compte_existe "$nom"; then faire deluser --quiet --remove-home "$nom"; fi ;;
    groupe)
      if groupe_existe "$nom"; then faire delgroup --quiet "$nom" || dire "Groupe $nom conservé (encore utilisé ?)."; fi ;;
    dossier | fichier)
      chemin_sur "$nom" || { dire "Chemin refusé : $nom (conservé)."; return 0; }
      if [[ -L "$nom" ]]; then dire "$nom est un lien : conservé."; return 0; fi
      if [[ "$type" == dossier && -d "$nom" ]]; then
        # Le labo est effacé en entier ; ailleurs (~/tp, Public), seulement s'il est vide
        if [[ "$nom" == "$LABO" ]]; then faire rm -r -- "$nom"
        else faire rmdir -- "$nom" 2> /dev/null || { dire "$nom n'est pas vide : conservé."; return 0; }; fi
      elif [[ "$type" == fichier && -f "$nom" ]]; then faire rm -- "$nom"; fi ;;
  esac
  oublier "$type" "$nom"
}
confirmer() {
  (( SIMULATION )) && return 0
  local rep
  read -r -p "$1 [o/N] " rep
  [[ "$rep" == o || "$rep" == O ]]
}

# ---- Les trois actions ----------------------------------------------------------
preparer() {
  local home_moi
  home_moi=$(getent passwd "$MOI" | cut -d: -f6)
  [[ -n "$home_moi" && "$home_moi" == "$HOMES"/?* && -d "$home_moi" ]] || erreur "répertoire d'accueil de $MOI introuvable ou hors de $HOMES."

  if compte_existe eleve && ! est_note compte eleve; then
    dire "Le compte eleve existe déjà : le script n'y touche pas."
    dire "Vérifie que les autres peuvent lire son dossier Public : ls -ld ~eleve ~eleve/Public"
  else
    creer_compte preparer eleve
    if creer_dossier preparer "$HOMES/eleve/Public" eleve:eleve 755; then
      creer_fichier preparer "$HOMES/eleve/Public/lisezmoi.txt" eleve:eleve 644 "Fichier public d'eleve"
      creer_fichier preparer "$HOMES/eleve/Public/notes.txt" eleve:eleve 644 "Un autre fichier"
    fi
    faire chmod 755 "$HOMES/eleve"     # pour que « ls ~eleve/Public » marche (TP3a Q17)
  fi

  creer_dossier preparer "$home_moi/tp" "$MOI:" 755 || true
  creer_fichier preparer "$home_moi/tp/essai1.txt" "$MOI:" 644 "essai 1"
  creer_fichier preparer "$home_moi/tp/essai2.txt" "$MOI:" 644 "essai 2"
  dire "Prêt : compte eleve (avec ~eleve/Public) et dossier $home_moi/tp."
}

labo() {
  local u g
  # Le labo n'utilise que des comptes et groupes créés par lui : sinon, on s'arrête
  for u in toto titi truc; do
    if compte_existe "$u" && ! est_note compte "$u"; then erreur "le compte $u existait avant ce script : labo refusé."; fi
  done
  for g in chose tata; do
    if groupe_existe "$g" && ! est_note groupe "$g"; then erreur "le groupe $g existait avant ce script : labo refusé."; fi
  done
  if [[ -e "$LABO" ]] && ! est_note dossier "$LABO"; then erreur "$LABO existait avant ce script : labo refusé."; fi
  groupe_existe users || erreur "le groupe users n'existe pas sur cette VM."

  # On repart d'un labo propre (seulement s'il a été créé par ce script)
  if [[ -e "$LABO" ]]; then supprimer dossier "$LABO"; fi

  creer_groupe labo chose
  creer_groupe labo tata
  creer_compte labo titi            # crée aussi le groupe titi
  creer_compte labo truc
  creer_compte labo toto users      # toto : groupe principal « users »

  creer_dossier labo "$LABO" root:root 755 || (( SIMULATION )) || erreur "impossible de créer $LABO."
  faire mkdir "$LABO/rep1"
  local f
  while read -r f proprio mode; do
    creer_fichier labo "$LABO/$f" "$proprio" "$mode" "contenu de $f"
  done << 'LISTE'
fic1      truc:chose 0357
fic2      titi:tata  0652
fic3      truc:chose 0740
fic4      toto:titi  0444
fic5      titi:chose 0762
fic6      titi:titi  0765
fic7      titi:chose 0666
rep1/fic8 toto:users 0765
LISTE
  faire chown titi:users "$LABO/rep1"; faire chmod 0757 "$LABO/rep1"   # drwxr-xrwx
  faire chown titi:users "$LABO";      faire chmod 0575 "$LABO"        # dr-xrwxr-x

  if (( SIMULATION )); then dire "[simulation] toto taperait : cp -f fic1 fic2 ; mv -f fic3 fic4 ; cat fic5 ; cp -f fic1 fic6 ; mv -f fic7 rep1/fic8 ; cp -f fic1 fic9"; return 0; fi

  dire "===== AVANT (vu par toto, umask 0023) ====="
  ls -al "$LABO" "$LABO/rep1/fic8"
  dire ""
  dire "===== Commandes tapées par toto ====="
  # runuser (util-linux) lance une commande sous un autre compte, sans mot de passe, depuis root
  runuser -u toto -- bash -c '
    umask 0023; cd "$1"
    for c in "cp -f fic1 fic2" "mv -f fic3 fic4" "cat fic5" "echo écrasé > fic5" \
             "cp -f fic1 fic6" "mv -f fic7 rep1/fic8" "cp -f fic1 fic9"; do
      echo "\$ $c"; eval "$c" 2>&1 | sed "s/^/    /" || true
    done' tp3 "$LABO"
  dire ""
  dire "===== APRÈS : compare avec ton tableau ! ====="
  ls -l "$LABO"/fic2 "$LABO"/fic4 "$LABO"/fic5 "$LABO"/fic6 "$LABO"/rep1/fic8 "$LABO"/fic9 || true
  dire "(fic9 et les fichiers écrasés n'ont pas été créés par le script : « nettoyer » les enlève avec le dossier $LABO.)"
}

nettoyer() {
  local quoi=${1:-labo} partie type nom
  [[ "$quoi" == labo || "$quoi" == tout ]] || erreur "nettoyer labo | tout"
  [[ -s "$TEMOIN" ]] || { dire "Rien à nettoyer : $TEMOIN est vide ou absent."; return 0; }
  dire "Le script va supprimer ce qu'il a créé ($quoi) :"
  awk -F'\t' -v q="$quoi" 'q == "tout" || $1 == "labo" { print "  - " $2 " " $3 }' "$TEMOIN"
  confirmer "Confirmer la suppression ?" || { dire "Abandon : rien n'a été supprimé."; return 0; }
  # Ordre : fichiers, dossiers, comptes, groupes (en partant de la fin du témoin)
  local liste t
  liste=$(awk -F'\t' -v q="$quoi" 'q == "tout" || $1 == "labo" { l[++n] = $0 } END { for (i = n; i > 0; i--) print l[i] }' "$TEMOIN")
  for t in fichier dossier compte groupe; do
    while IFS=$'\t' read -r partie type nom; do
      [[ "$type" == "$t" ]] || continue
      # un fichier dans un dossier déjà supprimé : il suffit de l'oublier
      if [[ "$type" == fichier && ! -e "$nom" ]]; then oublier fichier "$nom"; continue; fi
      supprimer "$type" "$nom"
    done <<< "$liste"
  done
  dire "Nettoyage terminé ($quoi)."
}

main() {
  local action="" arg=""
  while (( $# )); do
    case "$1" in
      --simulation) SIMULATION=1 ;;
      --utilisateur) [[ $# -ge 2 ]] || erreur "--utilisateur demande un nom."; MOI=$2; shift ;;
      -h | --help) sed -n '2,29p' "$0"; return 0 ;;
      *)
        if [[ -z "$action" && ( "$1" == preparer || "$1" == labo || "$1" == nettoyer ) ]]; then action=$1
        elif [[ "$action" == nettoyer && -z "$arg" && ( "$1" == labo || "$1" == tout ) ]]; then arg=$1
        else erreur "argument inconnu : $1 (voir --help)"; fi ;;
    esac
    shift
  done
  [[ -n "$action" ]] || erreur "indique preparer, labo ou nettoyer (voir --help)."

  if (( ! SIMULATION )) && [[ "$(id -u)" -ne 0 ]]; then
    erreur "lance-moi en root (su - , ou sudo bash $0 …), ou essaie d'abord --simulation."
  fi
  if [[ "$action" == preparer ]]; then
    [[ -n "$MOI" ]] || MOI=${SUDO_USER:-}
    [[ -n "$MOI" && "$MOI" != root ]] || erreur "je ne sais pas qui tu es : relance avec --utilisateur TON_LOGIN."
    [[ "$MOI" =~ ^[a-z_][a-z0-9_-]*$ ]] || erreur "login invalide : $MOI"
    compte_existe "$MOI" || erreur "le compte $MOI n'existe pas sur cette VM."
  fi
  (( SIMULATION )) && dire "=== Mode simulation : rien ne sera modifié ==="

  case "$action" in
    preparer) preparer ;;
    labo)     labo ;;
    nettoyer) nettoyer "$arg" ;;
  esac
}

# Lancé directement : on exécute. Chargé avec « source » (tests) : on ne fait rien.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then main "$@"; fi
