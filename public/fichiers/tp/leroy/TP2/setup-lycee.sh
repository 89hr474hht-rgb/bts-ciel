#!/bin/bash
# ==========================================================================
#  setup-lycee.sh — Configure une VM Debian 13 (XFCE) comme celle du lycée
#  pour les TP2a / TP2b (BTS CIEL).
#  À lancer UNE fois, en root :   su -    puis    bash setup-lycee.sh
#  Le script peut être relancé sans risque (il ne casse rien s'il est rejoué).
# ==========================================================================

# ---- 0. Vérifications -----------------------------------------------------
if [ "$(id -u)" -ne 0 ]; then
    echo "❌ Ce script doit être lancé en root. Tape d'abord :  su -"
    exit 1
fi
export PATH="$PATH:/usr/sbin:/sbin"

echo "=== Configuration de la VM « comme au lycée » ==="
read -r -p "Ton login (ton compte perso, ex. jml) : " MONLOGIN
if ! echo "$MONLOGIN" | grep -qE '^[a-z][a-z0-9_-]*$'; then
    echo "❌ Login invalide (minuscules, chiffres, - ou _ ; commence par une lettre)."
    exit 1
fi

# Crée un compte s'il n'existe pas, avec mot de passe = login (règle des TP)
creer_compte() {
    local u="$1"
    if id "$u" >/dev/null 2>&1; then
        echo "✔ Le compte $u existe déjà (mot de passe inchangé)."
    else
        adduser --disabled-password --comment "" "$u" >/dev/null 2>&1 \
          || adduser --disabled-password --gecos "" "$u" >/dev/null
        echo "$u:$u" | chpasswd
        echo "✔ Compte $u créé (mot de passe : $u)."
    fi
}

# ---- 1. Paquets utiles aux TP (si Internet disponible) --------------------
echo "--- Paquets (apt update crée aussi /var/cache/apt/pkgcache.bin, utilisé au TP2a Q26)"
apt-get update -qq || echo "⚠ Pas d'Internet : étape ignorée."
apt-get install -y -qq nano xdg-user-dirs xfce4-terminal thunar mousepad >/dev/null 2>&1 \
  || echo "⚠ Installation des paquets ignorée (ils sont sans doute déjà présents)."

# ---- 2. Réglages de création des comptes -----------------------------------
echo "--- Réglages de création des comptes"
# Dossiers personnels en 700 (comme au lycée / Debian 13)
if grep -qE '^#?\s*DIR_MODE=' /etc/adduser.conf; then
    sed -i -E 's/^#?\s*DIR_MODE=.*/DIR_MODE=0700/' /etc/adduser.conf
else
    echo "DIR_MODE=0700" >> /etc/adduser.conf
fi
# Étape du TP1 : décommenter SKEL et HOME dans /etc/default/useradd
sed -i -E 's|^#\s*SKEL=/etc/skel|SKEL=/etc/skel|; s|^#\s*HOME=/home|HOME=/home|' /etc/default/useradd

# ---- 3. Comptes et groupes ------------------------------------------------
echo "--- Comptes et groupes"
creer_compte "$MONLOGIN"
creer_compte eleve
groupadd -f vboxsf                       # groupe des dossiers partagés VirtualBox
adduser "$MONLOGIN" vboxsf >/dev/null 2>&1
adduser eleve vboxsf >/dev/null 2>&1
echo "✔ $MONLOGIN et eleve sont dans le groupe vboxsf."

# ---- 4. umask 0002 pour tout le monde (valeur attendue au TP2b Q9 et Q13) --
echo "--- umask par défaut = 0002"
sed -i -E 's/^UMASK\s+[0-9]+/UMASK\t\t002/' /etc/login.defs
grep -q 'pam_umask.so' /etc/pam.d/common-session \
  || echo "session optional pam_umask.so" >> /etc/pam.d/common-session
if ! grep -q '# TP-LYCEE umask' /etc/bash.bashrc; then
    printf '\n# TP-LYCEE umask\numask 0002\n' >> /etc/bash.bashrc
fi

# ---- 5. Dossiers personnels -------------------------------------------------
echo "--- Dossiers personnels (700 + dossiers Bureau, Public… en français)"
for u in "$MONLOGIN" eleve; do
    h="/home/$u"
    su - "$u" -c 'LANG=fr_FR.UTF-8 LC_ALL=fr_FR.UTF-8 xdg-user-dirs-update --force' >/dev/null 2>&1
    for d in Bureau Public Documents Téléchargements; do
        [ -d "$h/$d" ] || install -d -o "$u" -g "$u" -m 755 "$h/$d"
    done
    chmod 700 "$h"
done
echo "✔ /home/$MONLOGIN et /home/eleve sont en 700 (drwx------)."

# ---- 6. Fichier cigale.txt sur ton Bureau (TP2b) ---------------------------
cat > "/home/$MONLOGIN/Bureau/cigale.txt" <<'FABLE'
La Cigale, ayant chanté
Tout l'été,
Se trouva fort dépourvue
Quand la bise fut venue :
Pas un seul petit morceau
De mouche ou de vermisseau.
Elle alla crier famine
Chez la Fourmi sa voisine,
La priant de lui prêter
Quelque grain pour subsister
Jusqu'à la saison nouvelle.
"Je vous paierai,
Avant Oût, foi d'animal,
Intérêt et principal."
La Fourmi n'est pas prête :
C'est là son moindre défaut.
Que faisiez-vous au temps chaud ?
Dit-elle à cette emprunteuse.
- Nuit et jour à tout venant
Je chantais, ne vous déplaise.
- Vous chantiez ? j'en suis fort aise.
Eh bien! dansez maintenant.
FABLE
chown "$MONLOGIN:$MONLOGIN" "/home/$MONLOGIN/Bureau/cigale.txt"
chmod 664 "/home/$MONLOGIN/Bureau/cigale.txt"
echo "✔ cigale.txt déposé sur le Bureau de $MONLOGIN."

# ---- 7. Autoriser la connexion graphique de root (TP2a Q1) ---------------
# Debian bloque root sur l'écran de connexion LightDM ; le lycée l'autorise.
if [ -f /etc/pam.d/lightdm ] && grep -qE '^[^#].*pam_succeed_if.so user != root' /etc/pam.d/lightdm; then
    sed -i -E 's/^([^#].*pam_succeed_if.so user != root.*)/# \1   # désactivé par setup-lycee.sh/' /etc/pam.d/lightdm
    echo "✔ Connexion graphique de root autorisée (à réserver à une VM de TP !)."
else
    echo "✔ Connexion graphique de root : rien à changer."
fi

# ---- 8. Bilan -----------------------------------------------------------
echo
echo "=================== BILAN ==================="
id "$MONLOGIN"; id eleve
ls -ld /home/"$MONLOGIN" /home/eleve
echo "UMASK dans /etc/login.defs : $(awk '/^UMASK/{print $2}' /etc/login.defs)"
echo "============================================="
echo "✅ Terminé. Déconnecte-toi puis reconnecte-toi (ou redémarre) pour"
echo "   que les groupes et l'umask s'appliquent. Pense à faire un instantané !"
