// Tests du correcteur des réponses tapées : `npm test`
// Cas de non-régression tirés de l'audit du 3 décembre 2026 (§6 U3) et du cahier des charges (§4.6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corriger, canonique, type Langage } from '../src/lib/correcteur.ts';

const q = (langage: Langage, reponses: string[], motifs: string[] = []) => ({ langage, reponses, motifs });
const ok = (qq: ReturnType<typeof q>, s: string) => assert.equal(corriger(qq, s).juste, true, `devrait être accepté : ${s}`);
const ko = (qq: ReturnType<typeof q>, s: string) => assert.equal(corriger(qq, s).juste, false, `devrait être refusé : ${s}`);

test('Bash : espaces autour des redirections', () => {
  const muette = q('bash', ['./sorties > /dev/null 2>&1', './sorties &> /dev/null']);
  ok(muette, './sorties >/dev/null 2>&1');
  ok(muette, './sorties  >  /dev/null   2>&1');
  ok(muette, './sorties 1> /dev/null 2>&1');
  ok(muette, './sorties &>/dev/null');
  ko(muette, './sorties > /dev/null 2 >&1'); // « 2 » devient un argument
  ko(muette, './sorties 2>&1 > /dev/null'); // ordre des redirections : les erreurs restent à l'écran
  const log = q('bash', ['./sauvegarde 2>> erreurs.log']);
  ok(log, './sauvegarde 2>>erreurs.log');
  ko(log, './sauvegarde 2 >> erreurs.log'); // le piège enseigné
  ko(log, './sauvegarde 2> erreurs.log');
  ko(log, './sauvegarde >> erreurs.log');
});

test('Bash : guillemets', () => {
  const path = q('bash', ['echo $PATH', 'echo "$PATH"', 'echo ${PATH}']);
  ok(path, 'echo "${PATH}"');
  ko(path, "echo '$PATH'"); // affiche le texte $PATH
  ko(path, 'echo PATH');
  const cut = q('bash', ["cut -d';' -f3 annuaire.txt", "cut -d ';' -f3 annuaire.txt"]);
  ok(cut, 'cut -d";" -f3 annuaire.txt');
  ok(cut, 'cut -d\\; -f3 annuaire.txt');
  ok(cut, 'cut -d ";" -f3 annuaire.txt');
  ok(cut, "cut -d ';' -f3 annuaire.txt");
  ko(cut, 'cut -d; -f3 annuaire.txt'); // ; non protégé = fin de commande
  const esp = q('bash', ['cp un\\ fichier.txt fic', 'cp "un fichier.txt" fic']);
  ok(esp, "cp 'un fichier.txt' fic");
  ok(esp, 'cp un" "fichier.txt fic');
  ko(esp, 'cp un fichier.txt fic');
  ko(esp, "cp \"un fichier.txt' fic"); // guillemets mélangés : jamais accepté
  assert.ok(corriger(esp, "cp \"un fichier.txt' fic").malFormee);
  const glob = q('bash', ['ls [aA]*']);
  ko(glob, 'ls "[aA]*"'); // protégé : plus de motif
  ok(glob, 'ls [aA]*');
});

test('Bash : arithmétique, tests, casse', () => {
  const n = q('bash', ['(( n >= 100 ))']);
  ok(n, '((n>=100))');
  ok(n, '((  n >=100 ))');
  const r = q('bash', ['echo $(( a % b ))']);
  ok(r, 'echo $((a%b))');
  const umask = q('bash', ['077', 'umask 077', '77', 'umask 77']);
  ok(umask, 'umask 77');
  ok(umask, 'umask  077');
  ko(umask, 'umask 022');
  const ch = q('bash', ['chmod u+x script.sh']);
  ko(ch, 'CHMOD u+x script.sh'); // Bash respecte la casse
  ko(ch, 'chmod U+x script.sh');
  const d = q('bash', ['[[ -d sauvegarde ]]']);
  ok(d, '[[ -d "sauvegarde" ]]');
  ok(d, "[[ -d 'sauvegarde' ]]");
  ko(d, '[[-d sauvegarde]]');
});

test('PHP', () => {
  const h = q('php', ["header('Location: meteo.php');", "header('Location: meteo.php'); exit;"]);
  ok(h, 'header("Location: meteo.php");');
  ok(h, "header( 'Location: meteo.php' ) ;");
  ok(h, "header('Location: meteo.php'); exit;");
  ok(h, "header('Location: meteo.php');exit;");
  ko(h, "header('Location : meteo.php');");
  const p = q('php', ['$_POST["login"]']);
  ok(p, "$_POST['login']");
  ko(p, '$_GET["login"]');
  // '…$x' ≠ "…$x" en PHP (interpolation)
  assert.notEqual(canonique("echo '$x';", 'php'), canonique('echo "$x";', 'php'));
});

test('JavaScript', () => {
  const t = q('js', ['document.getElementById("p1").innerHTML = "Bonjour";', 'document.getElementById("p1").textContent = "Bonjour";']);
  ok(t, "document.getElementById('p1').textContent = 'Bonjour'");
  ok(t, 'document.getElementById("p1").textContent="Bonjour";');
  ko(t, 'document.getElementById("p1").textContent = "bonjour";'); // le texte compte
  ko(t, 'document.getElementByID("p1").textContent = "Bonjour";'); // casse
  const s = q('js', ['setInterval(changer, 3000);', 'setInterval(() => changer(), 3000);']);
  ok(s, 'setInterval(() => changer(), 3000)');
  ok(s, 'setInterval(()=>changer(),3000);');
  ko(s, 'setInterval(changer(), 3000)'); // appelle changer une seule fois
  ko(s, 'setTimeout(changer, 3000)');
  ko(s, 'setInterval(changer, 300)');
  const m = q('js', ['(E1 & 0x20) != 0']);
  ok(m, '(E1&0x20)!=0');
  ko(m, '(E1 && 0x20) != 0');
  ko(m, 'E1 & 0x20 != 0'); // priorité : 0x20 != 0 est calculé d'abord
});

test('C++', () => {
  const d = q('cpp', ['const int MAXIMUM = 50;', '#define MAXIMUM 50']);
  ok(d, '#define MAXIMUM 50');
  ok(d, '# define MAXIMUM 50');
  ok(d, 'const int MAXIMUM=50;');
  ko(d, '#define MAXIMUM 50;'); // le ; ferait partie de la valeur
  ko(d, 'const int MAXIMUM = 50'); // ; obligatoire en C++
  const c = q('cpp', ["case '3':"]);
  ok(c, "case '3' :");
  ko(c, 'case "3":'); // chaîne ≠ caractère
  ko(c, 'case 3:');
  const imp = q('cpp', ['n % 2 != 0']);
  ok(imp, 'n%2!=0');
  ko(imp, 'n % 2 == 1');
});

test('Compilation (commande bash avec options)', () => {
  const opts = '(\\s+-(W[\\w=+-]*|std=c\\+\\+\\d+|g|O\\d?|pedantic))*';
  const g = q('bash', ['g++ mesure.cpp -o mesure', 'g++ -o mesure mesure.cpp'], [
    `^g\\+\\+${opts}\\s+(\\./)?mesure\\.cpp${opts}\\s+-o\\s*(\\./)?mesure${opts}$`,
    `^g\\+\\+${opts}\\s+-o\\s*(\\./)?mesure${opts}\\s+(\\./)?mesure\\.cpp${opts}$`,
  ]);
  ok(g, 'g++ -Wall -Wextra mesure.cpp -o mesure');
  ok(g, 'g++ mesure.cpp -o mesure -Wall');
  ok(g, 'g++ -o mesure mesure.cpp');
  ko(g, 'g++ mesure.cpp -o mesure.cpp'); // écraserait le source
  ko(g, 'g++ mesure.cpp');
  ko(g, 'gcc mesure.cpp -o mesure');
});

test('HTML et CSS', () => {
  const l = q('html', ['<link rel="stylesheet" href="./static/css/meteo.css">']);
  ok(l, "<link href='./static/css/meteo.css' rel='stylesheet'>");
  ok(l, '<LINK rel=stylesheet href="./static/css/meteo.css" />');
  ko(l, '<link rel="stylesheet" href="./static/css/meteo.css"'); // balise non fermée
  ko(l, '<link rel="stylesheet" href="static/meteo.css">');
  const c = q('css', ['position: sticky; top: 0;']);
  ok(c, 'position:sticky;top:0');
  ok(c, 'POSITION: sticky; top: 0;');
  ko(c, 'position: fixed; top: 0;');
  const h = q('css', ['#FFA500']);
  ok(h, '#ffa500');
});

test('Sortie d\'un programme et texte', () => {
  const s = q('sortie', ['12 -4']);
  ok(s, '12  -4');
  ko(s, '12-4');
  ko(s, '12 4');
  const r = q('regex', ['^\\d{5}$']);
  ok(r, '^\\d{5}$');
  ko(r, '^\\d{5}');
});

test('Réponse presque juste : signalée, mais refusée', () => {
  const v = corriger(q('bash', ['./sauvegarde 2>> erreurs.log']), './sauvegarde 2 >> erreurs.log');
  assert.equal(v.juste, false);
  assert.equal(v.presque, true);
});
