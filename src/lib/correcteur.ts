/**
 * Correction des réponses tapées au clavier (quiz et tests blancs, hors maths).
 *
 * Principe : on ne compare jamais deux textes « en effaçant ce qui gêne ». Chaque réponse est
 * découpée selon les règles du langage (mots et redirections en Bash, jetons en C++/JS/PHP,
 * balises et attributs en HTML), puis remise sous une forme canonique. Deux réponses ne sont
 * égales que si elles ont le même sens pour le langage :
 *   - Bash : `>/dev/null` = `> /dev/null`, `-d ';'` = `-d ";"` = `-d \;`,
 *            mais `2 >> f` ≠ `2>> f` et `'$PATH'` ≠ `"$PATH"`.
 *   - C++ / JS / PHP / CSS : les espaces entre jetons ne comptent pas, ceux des chaînes si.
 *     JS : '…' = "…" ; PHP : '…' = "…" seulement sans $ ni \ ; C++ : 'a' (char) ≠ "a" (chaîne).
 *   - HTML : casse des balises, ordre et guillemets des attributs sans importance.
 * Une réponse mal formée (guillemet non fermé…) n'est jamais acceptée, même par un motif.
 */

export type Langage = 'bash' | 'cpp' | 'js' | 'php' | 'css' | 'html' | 'regex' | 'sortie' | 'texte';

export type QuestionSaisie = {
  reponses: string[];
  motifs?: string[];
  langage?: Langage;
  casse?: boolean;
};

export type Verdict = {
  juste: boolean;
  /** La réponse ne diffère d'une réponse attendue que par l'écriture (espaces, guillemets, casse) */
  presque?: boolean;
  /** Réponse impossible à analyser (ex. guillemet non fermé) */
  malFormee?: string;
};

class Erreur extends Error {}

// ---------------------------------------------------------------------------------------------
// Bash
// ---------------------------------------------------------------------------------------------

// Caractères qui ont un sens spécial quand ils ne sont pas protégés (un caractère protégé est écrit « \c »)
const SPECIAUX_BASH = new Set([...' \t\'"\\$`*?[{}()|&;<>~#!']);

/** Lit une expansion $… à partir de s[i] === '$' ; renvoie [texte, nouvel indice]. */
function lireDollar(s: string, i: number): [string, number] {
  const n = s[i + 1];
  if (n === '(') {
    // $(…) ou $((…)) : on lit jusqu'à la parenthèse fermante correspondante
    const arith = s[i + 2] === '(';
    let prof = 0;
    let j = i + 1;
    for (; j < s.length; j++) {
      if (s[j] === '(') prof++;
      else if (s[j] === ')') { prof--; if (prof === 0) break; }
    }
    if (j >= s.length) throw new Erreur('parenthèse non fermée');
    let corps = s.slice(i, j + 1);
    // Dans $(( … )), les espaces ne comptent pas
    if (arith) corps = corps.replace(/\s+/g, '');
    else corps = '$(' + canonBash(corps.slice(2, -1)) + ')';
    return [corps, j + 1];
  }
  if (n === '{') {
    const j = s.indexOf('}', i);
    if (j === -1) throw new Erreur('accolade non fermée');
    const nom = s.slice(i + 2, j);
    // ${PATH} = $PATH (nom simple)
    return [/^[A-Za-z_]\w*$/.test(nom) ? '$' + nom : '${' + nom + '}', j + 1];
  }
  const m = /^([A-Za-z_]\w*|[0-9#?@*$!-])/.exec(s.slice(i + 1));
  if (m) return ['$' + m[1], i + 1 + m[1].length];
  return ['\\$', i + 1]; // $ seul = caractère littéral
}

/** Découpe une ligne Bash en jetons canoniques (mots et opérateurs). */
function jetonsBash(s: string): string[] {
  const jetons: string[] = [];
  let i = 0;
  const L = s.length;
  const espace = (c: string) => c === ' ' || c === '\t' || c === '\n';
  while (i < L) {
    const c = s[i];
    if (espace(c)) { i++; continue; }
    if (c === '#' ) { break; } // commentaire en début de mot
    // (( … )) : arithmétique, espaces sans importance
    if (s.startsWith('((', i)) {
      const j = s.indexOf('))', i);
      if (j === -1) throw new Erreur('(( non fermé');
      jetons.push('((' + s.slice(i + 2, j).replace(/\s+/g, '') + '))');
      i = j + 2;
      continue;
    }
    // Redirections : [n]> [n]>> [n]< &> &>> >& <& >| <<< <<, avec descripteur éventuel collé
    const red = /^(\d*)(&>>|&>|>>|>&|<&|>\||<<<|<<|<>|>|<)(\d+-?|-)?/.exec(s.slice(i));
    if (red) {
      // Ici on est toujours en début de mot : « 2>> » est un descripteur collé à l'opérateur,
      // alors que « 2 >> » est un mot « 2 » suivi de l'opérateur (ce n'est pas la même commande)
      {
        let fd = red[1];
        let op = red[2];
        let cible = red[3] ?? '';
        if ((op === '>' || op === '>>' || op === '>|') && fd === '1') fd = '';
        if (op === '<' && fd === '0') fd = '';
        if ((op === '>&' || op === '<&') && !cible) {
          // >& fichier (bash) : équivalent de &>
          if (op === '>&') { op = '&>'; }
        }
        jetons.push(fd + op + cible);
        i += red[0].length;
        continue;
      }
    }
    if (s.startsWith('&&', i) || s.startsWith('||', i) || s.startsWith(';;', i)) { jetons.push(s.slice(i, i + 2)); i += 2; continue; }
    if ('|;&()'.includes(c)) { jetons.push(c); i++; continue; }
    // Un mot : suite de morceaux non séparés par un espace ou un opérateur
    let mot = '';
    while (i < L && !espace(s[i]) && !'|;&()<>'.includes(s[i])) {
      const d = s[i];
      if (d === "'") {
        const j = s.indexOf("'", i + 1);
        if (j === -1) throw new Erreur('apostrophe non fermée');
        for (const x of s.slice(i + 1, j)) mot += SPECIAUX_BASH.has(x) ? '\\' + x : x;
        i = j + 1;
      } else if (d === '"') {
        let j = i + 1;
        let dedans = '';
        let expansion = false;
        while (j < L && s[j] !== '"') {
          if (s[j] === '\\' && j + 1 < L && '$`"\\\n'.includes(s[j + 1])) { dedans += SPECIAUX_BASH.has(s[j + 1]) ? '\\' + s[j + 1] : s[j + 1]; j += 2; continue; }
          if (s[j] === '$') { const [t, k] = lireDollar(s, j); dedans += t; expansion = expansion || !t.startsWith('\\'); j = k; continue; }
          if (s[j] === '`') { const k = s.indexOf('`', j + 1); if (k === -1) throw new Erreur('accent grave non fermé'); dedans += '$(' + canonBash(s.slice(j + 1, k)) + ')'; expansion = true; j = k + 1; continue; }
          dedans += SPECIAUX_BASH.has(s[j]) ? '\\' + s[j] : s[j];
          j++;
        }
        if (j >= L) throw new Erreur('guillemet non fermé');
        // Sans expansion, "…" = '…' = caractères échappés ; avec expansion, on garde les guillemets
        mot += expansion ? '"' + dedans + '"' : dedans;
        i = j + 1;
      } else if (d === '\\') {
        if (i + 1 >= L) throw new Erreur('\\ en fin de ligne');
        const x = s[i + 1];
        mot += SPECIAUX_BASH.has(x) ? '\\' + x : x;
        i += 2;
      } else if (d === '$') {
        const [t, k] = lireDollar(s, i);
        mot += t;
        i = k;
      } else if (d === '`') {
        const k = s.indexOf('`', i + 1);
        if (k === -1) throw new Erreur('accent grave non fermé');
        mot += '$(' + canonBash(s.slice(i + 1, k)) + ')';
        i = k + 1;
      } else {
        mot += d; // caractère non protégé (y compris * ? [ ] { } ~ = : sens spécial conservé)
        i++;
      }
    }
    jetons.push(mot);
  }
  return jetons;
}

function canonBash(s: string): string {
  return jetonsBash(s).join(' ');
}

// ---------------------------------------------------------------------------------------------
// Langages « à la C » : C++, JavaScript, PHP, CSS
// ---------------------------------------------------------------------------------------------

const OPERATEURS = [
  '>>>=', '<<=', '>>=', '===', '!==', '**=', '...', '<=>', '??=',
  '=>', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
  '->', '::', '<<', '>>', '??', '?.', '**',
].sort((a, b) => b.length - a.length);

function chaine(s: string, i: number, q: string): [string, number] {
  let j = i + 1;
  let contenu = '';
  while (j < s.length && s[j] !== q) {
    if (s[j] === '\\' && j + 1 < s.length) { contenu += s[j] + s[j + 1]; j += 2; continue; }
    contenu += s[j];
    j++;
  }
  if (j >= s.length) throw new Erreur('chaîne non fermée');
  return [contenu, j + 1];
}

function jetonsC(s: string, langage: 'cpp' | 'js' | 'php' | 'css'): string[] {
  const t: string[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (s.startsWith('//', i) && langage !== 'css') { const j = s.indexOf('\n', i); i = j === -1 ? s.length : j; continue; }
    if (s.startsWith('/*', i)) { const j = s.indexOf('*/', i + 2); if (j === -1) throw new Erreur('commentaire non fermé'); i = j + 2; continue; }
    if (c === '"' || c === "'" || (c === '`' && langage === 'js')) {
      const [contenu, j] = chaine(s, i, c);
      let canon: string;
      if (langage === 'cpp') canon = c + contenu + c; // 'a' (caractère) ≠ "a" (chaîne)
      else if (langage === 'php') canon = (c === '"' && /[$\\]/.test(contenu)) ? '"' + contenu + '"' : (c === "'" && /\\/.test(contenu) ? "'" + contenu + "'" : '«' + contenu + '»');
      else if (langage === 'js' && c === '`' && contenu.includes('${')) canon = '`' + contenu + '`';
      else canon = '«' + contenu.replace(/\\(['"`])/g, '$1') + '»';
      t.push(canon);
      i = j;
      continue;
    }
    const nombre = /^(0[xX][0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?[fFlLuU]*|\.\d+(?:[eE][+-]?\d+)?[fF]?)/.exec(s.slice(i));
    if (nombre) { t.push(nombre[1]); i += nombre[1].length; continue; }
    const ident = /^[A-Za-z_$#@][\w$-]*/.exec(s.slice(i));
    if (ident) {
      // Le tiret fait partie des identifiants CSS (background-color) mais pas des autres langages
      let mot = langage === 'css' ? ident[0] : ident[0].replace(/-.*$/, '');
      if (langage !== 'css' && mot.startsWith('#')) mot = '#'; // # define = #define
      t.push(mot);
      i += mot.length;
      continue;
    }
    const op = OPERATEURS.find((o) => s.startsWith(o, i));
    if (op) { t.push(op); i += op.length; continue; }
    t.push(c);
    i++;
  }
  // #define → « # define »
  const sortie: string[] = [];
  for (const x of t) if (x.startsWith('#') && x.length > 1 && langage !== 'css') sortie.push('#', x.slice(1)); else sortie.push(x);
  return sortie;
}

function canonC(s: string, langage: 'cpp' | 'js' | 'php' | 'css'): string {
  let j = jetonsC(s, langage);
  // JavaScript : le point-virgule final est facultatif (insertion automatique)
  if (langage === 'js' && j[j.length - 1] === ';') j = j.slice(0, -1);
  // CSS : dernier « ; » d'un bloc facultatif, casse sans importance hors chaînes
  if (langage === 'css') {
    j = j.filter((x, k) => !(x === ';' && (k === j.length - 1 || j[k + 1] === '}')));
    j = j.map((x) => (x.startsWith('«') ? x : x.toLowerCase()));
  }
  return j.join(' ');
}

// ---------------------------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------------------------

const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

function canonHtml(s: string): string {
  const sortie: string[] = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === '<') {
      const fin = /^<\s*(\/?)\s*([A-Za-z][\w-]*)/.exec(s.slice(i));
      if (!fin) throw new Erreur('balise mal formée');
      const ferme = fin[1] === '/';
      const nom = fin[2].toLowerCase();
      let j = i + fin[0].length;
      const attrs: string[] = [];
      for (;;) {
        while (j < s.length && /\s/.test(s[j])) j++;
        if (j >= s.length) throw new Erreur('balise non fermée');
        if (s[j] === '>') { j++; break; }
        if (s.startsWith('/>', j)) { j += 2; break; }
        const a = /^([^\s"'>/=]+)/.exec(s.slice(j));
        if (!a) throw new Erreur('attribut mal formé');
        const nomA = a[1].toLowerCase();
        j += a[1].length;
        while (j < s.length && /\s/.test(s[j])) j++;
        let valeur: string | null = null;
        if (s[j] === '=') {
          j++;
          while (j < s.length && /\s/.test(s[j])) j++;
          if (s[j] === '"' || s[j] === "'") {
            const k = s.indexOf(s[j], j + 1);
            if (k === -1) throw new Erreur('guillemet non fermé');
            valeur = s.slice(j + 1, k);
            j = k + 1;
          } else {
            const v = /^[^\s>]+/.exec(s.slice(j));
            if (!v) throw new Erreur('valeur manquante');
            valeur = v[0];
            j += v[0].length;
          }
        }
        attrs.push(valeur === null ? nomA : `${nomA}="${valeur}"`);
      }
      attrs.sort();
      sortie.push(`<${ferme ? '/' : ''}${nom}${attrs.length ? ' ' + attrs.join(' ') : ''}>`);
      if (!ferme && VIDES.has(nom)) { /* balise vide : rien à fermer */ }
      i = j;
    } else {
      const k = s.indexOf('<', i);
      const texte = s.slice(i, k === -1 ? s.length : k).replace(/\s+/g, ' ').trim();
      if (texte) sortie.push(texte);
      i = k === -1 ? s.length : k;
    }
  }
  // </br>, </img>… n'existent pas : on retire les fermetures de balises vides
  return sortie.filter((x) => !/^<\/(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)>$/.test(x)).join('');
}

// ---------------------------------------------------------------------------------------------
// Forme canonique et correction
// ---------------------------------------------------------------------------------------------

/** Forme canonique d'une réponse ; lève une erreur si la réponse est mal formée. */
export function canonique(s: string, langage: Langage, casse = false): string {
  const t = s.trim();
  switch (langage) {
    case 'bash': return canonBash(t);
    case 'cpp': case 'js': case 'php': case 'css': return canonC(t, langage);
    case 'html': return canonHtml(t);
    case 'regex': return t; // exact : chaque caractère compte
    case 'sortie': {
      // Ce qu'affiche un programme : les espaces multiples ne comptent pas, le reste si
      const x = t.replace(/\s+/g, ' ');
      return casse ? x : x.toLowerCase();
    }
    case 'texte':
    default: {
      const x = t.replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/[’‘]/g, "'");
      return casse ? x : x.toLowerCase();
    }
  }
}

/** Forme très lâche : pour repérer une réponse « presque » juste (même texte à l'écriture près). */
function lache(s: string): string {
  return s.toLowerCase().replace(/[‘’`'“”«»"]/g, '"').replace(/\s+/g, '');
}

function essai(s: string, langage: Langage, casse: boolean): string | Erreur {
  try { return canonique(s, langage, casse); } catch (e) { return e instanceof Erreur ? e : new Erreur(String(e)); }
}

export function corriger(q: QuestionSaisie, saisie: string): Verdict {
  const langage = q.langage ?? 'texte';
  const casse = q.casse ?? false;
  const valeur = saisie.trim();
  if (!valeur) return { juste: false };
  const c = essai(valeur, langage, casse);
  if (c instanceof Erreur) return { juste: false, malFormee: c.message };
  for (const r of q.reponses) {
    const cr = essai(r, langage, casse);
    if (!(cr instanceof Erreur) && cr === c) return { juste: true };
  }
  for (const m of q.motifs ?? []) {
    if (new RegExp(m, casse ? '' : 'i').test(valeur)) return { juste: true };
  }
  const l = lache(valeur);
  if (q.reponses.some((r) => lache(r) === l)) return { juste: false, presque: true };
  return { juste: false };
}
