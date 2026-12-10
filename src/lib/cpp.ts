/**
 * Mini-interpréteur C++ pour débutants (cours « C++ »), sans eval.
 * Source → jetons → arbre → vérification (types, noms, constantes) → exécution.
 * `executer(source, clavier, { trace: true })` renvoie aussi chaque pas (ligne, variables, sortie).
 *
 * Géré : int short float double char bool string const, #include #define, using namespace std,
 * cout cin endl getline getchar, échec de lecture de cin (fail, good, eof, clear, ignore), if switch while do for break continue, fonctions (valeur et &), transtypages,
 * tableaux à une dimension (taille constante, liste { }, t[i], cin >> t[i], sizeof, paramètre float t[] ou float *t par adresse,
 * indice hors du tableau = arrêt avec explication).
 * Non géré (message clair) : tableaux à deux dimensions, pointeurs (sauf le paramètre float *t, lu comme float t[]), struct, class, fichiers.
 */
export type Type = 'int' | 'short' | 'char' | 'bool' | 'float' | 'double' | 'string' | 'void' | 'cstr' | 'ostream' | 'istream' | 'manip' | 'tab';
export type Msg = { g: 'erreur' | 'avertissement' | 'liens' | 'execution'; ligne: number; texte: string; gpp?: string };
export type Seg = { t: string; c: 'out' | 'in' };
/** Une boîte de la mémoire ; pour un tableau, `cases` donne chaque case (et `v` un résumé « {1, 2, 3} »). */
export type Case = { n: string; t: string; v: string; init: boolean; cases?: { v: string; init: boolean }[] };
export type Pas = { ligne: number; sortie: number; cadres: { fn: string; vars: Case[] }[]; note?: string };
export type Resultat = { messages: Msg[]; sortie: Seg[]; texte: string; code: number | null; attente: boolean; pas: Pas[] };

type Jeton = { k: 'id' | 'num' | 'chr' | 'str' | 'op' | 'fin'; v: string; l: number; p: number; f: number };
type N = any; // nœud de l'arbre

const TYPES = ['int', 'short', 'char', 'bool', 'float', 'double', 'string', 'void'];
const MOTS = [...TYPES, 'const', 'if', 'else', 'switch', 'case', 'default', 'while', 'do', 'for', 'break', 'continue', 'return', 'using', 'namespace', 'true', 'false', 'sizeof', 'static_cast'];
const NON_GERES: Record<string, string> = { struct: 'les structures', class: 'les classes', auto: 'le type auto', unsigned: 'le type unsigned', long: 'le type long', new: 'new', delete: 'delete', goto: 'goto', vector: 'vector', array: 'array', ifstream: 'les fichiers', ofstream: 'les fichiers', enum: 'enum', typedef: 'typedef', try: 'try', template: 'template' };
const ENTIERS = ['int', 'short', 'char', 'bool'];
const NUM = [...ENTIERS, 'float', 'double'];
const OCTETS: Record<string, number> = { bool: 1, char: 1, short: 2, int: 4, float: 4, double: 8, string: 32 };
const MATHS: Record<string, (...a: number[]) => number> = { sqrt: Math.sqrt, pow: Math.pow, floor: Math.floor, ceil: Math.ceil, round: (x) => Math.sign(x) * Math.round(Math.abs(x)), fabs: Math.abs, abs: Math.abs, sin: Math.sin, cos: Math.cos };
const nomG = (t: string) => ({ string: 'std::string', cstr: 'const char*', ostream: 'std::ostream', istream: 'std::istream' })[t] ?? t;
const octetsTexte = (s: string) => new TextEncoder().encode(s).length;

class Erreur extends Error {
  msg: Msg;
  constructor(ligne: number, texte: string, gpp?: string, g: Msg['g'] = 'erreur') { super(texte); this.msg = { g, ligne, texte, gpp }; }
}
class Arret extends Error { pourquoi: 'attente' | 'fin'; constructor(p: 'attente' | 'fin') { super(p); this.pourquoi = p; } }

/** Nombre réel comme cout l'affiche (6 chiffres significatifs). */
export function reel(v: number): string {
  if (Number.isNaN(v)) return 'nan';
  if (!Number.isFinite(v)) return v > 0 ? 'inf' : '-inf';
  if (v === 0) return Object.is(v, -0) ? '-0' : '0';
  const [m, e] = v.toExponential(5).split('e');
  const x = Number(e);
  const net = (s: string) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
  if (x < -4 || x >= 6) return `${net(m)}e${x < 0 ? '-' : '+'}${String(Math.abs(x)).padStart(2, '0')}`;
  return net(v.toFixed(5 - x));
}

function proche(mot: string, liste: string[]): string | undefined {
  const d = (a: string, b: string) => {
    const t = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) t[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) t[i][j] = Math.min(t[i][j], t[i - 2][j - 2] + 1);
    }
    return t[a.length][b.length];
  };
  const max = mot.length < 2 ? 0 : mot.length <= 4 ? 1 : 2;
  return liste.map((x) => [x, x.toLowerCase() === mot.toLowerCase() ? 0 : d(mot, x)] as [string, number]).filter(([x, n]) => n <= max && x !== mot).sort((a, b) => a[1] - b[1])[0]?.[0];
}

// ------------------------------------------------------------------ Jetons
const OPS = ['<<=', '>>=', '::', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '->', '{', '}', '(', ')', '[', ']', ';', ',', ':', '?', '<', '>', '=', '+', '-', '*', '/', '%', '!', '&', '|', '^', '~', '.'];
const ECHAP: Record<string, string> = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"', '0': '\0', r: '\r', a: '\x07' };

function decouper(src: string, defs: Map<string, Jeton[]>, includes: string[], l0 = 1): Jeton[] {
  const js: Jeton[] = [];
  let i = 0, l = l0;
  const push = (k: Jeton['k'], v: string, p: number) => js.push({ k, v, l, p, f: i });
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { l++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) {
      const fin = src.indexOf('*/', i + 2);
      if (fin < 0) throw new Erreur(l, 'le commentaire /* n’est jamais refermé par */', 'unterminated comment');
      l += src.slice(i, fin).split('\n').length - 1; i = fin + 2; continue;
    }
    if (c === '#') {
      const fin = src.indexOf('\n', i) < 0 ? src.length : src.indexOf('\n', i);
      const ligne = src.slice(i, fin).replace(/\/\/.*$/, '').trim();
      const inc = ligne.match(/^#\s*include\s*(<[^>]+>|"[^"]+")\s*;?$/), def = ligne.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
      if (inc) includes.push(inc[1].slice(1, -1).trim());
      else if (def) defs.set(def[1], decouper(def[2], defs, includes, l).map((j) => ({ ...j, l, p: i, f: i })));
      else if (/^#\s*include/.test(ligne)) throw new Erreur(l, 'un include s’écrit #include <iostream>, avec les deux chevrons et sans « ; »', '#include expects "FILENAME" or <FILENAME>');
      else throw new Erreur(l, `directive inconnue : ${ligne}`, 'invalid preprocessing directive');
      i = fin; continue;
    }
    const p = i;
    if (/[A-Za-z_]/.test(c)) {
      while (i < src.length && /\w/.test(src[i])) i++;
      const v = src.slice(p, i), d = defs.get(v);
      if (d) d.forEach((j) => js.push({ ...j, l, p, f: i }));
      else push('id', v, p);
      continue;
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] ?? ''))) {
      const m = src.slice(i).match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFlLuU]*/)!;
      i += m[0].length;
      if (/\w/.test(src[i] ?? '')) throw new Erreur(l, `« ${src.slice(p).match(/^[\w.]+/)![0]} » n’est ni un nombre ni un nom : un nom ne commence pas par un chiffre`, 'unable to find numeric literal operator');
      push('num', m[0], p); continue;
    }
    if (c === '"' || c === "'") {
      let v = ''; i++;
      while (i < src.length && src[i] !== c && src[i] !== '\n') {
        if (src[i] === '\\') { v += ECHAP[src[i + 1]] ?? src[i + 1]; i += 2; } else v += src[i++];
      }
      if (src[i] !== c) throw new Erreur(l, `il manque ${c === '"' ? 'le guillemet' : 'l’apostrophe'} de fin`, `missing terminating ${c} character`);
      i++;
      if (c === "'" && !v) throw new Erreur(l, 'un caractère vide \'\' n’existe pas', 'empty character constant');
      push(c === '"' ? 'str' : 'chr', v, p); continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new Erreur(l, `caractère interdit dans le code : « ${c} »${'“”«»'.includes(c) ? ' (guillemets droits " attendus)' : /[À-ÿ]/.test(c) ? ' (pas d’accent dans les noms)' : ''}`, `stray '${c}' in program`);
    i += op.length; push('op', op, p);
  }
  return js;
}

// ------------------------------------------------------------------ Analyse
class Analyse {
  js: Jeton[]; i = 0; src: string; msgs: Msg[]; usingStd = false; importes = new Set<string>();
  constructor(src: string, js: Jeton[], msgs: Msg[]) {
    this.src = src; this.msgs = msgs;
    this.js = [...js, { k: 'fin', v: '', l: js.length ? js[js.length - 1].l : 1, p: src.length, f: src.length }];
  }
  get j() { return this.js[this.i]; }
  get av() { return this.js[Math.max(0, this.i - 1)]; }
  est(v: string, d = 0) { const j = this.js[this.i + d]; return !!j && (j.k === 'op' || j.k === 'id') && j.v === v; }
  mange(v: string) { if (!this.est(v)) return false; this.i++; return true; }
  montre(j = this.j) { return j.k === 'fin' ? 'la fin du fichier' : j.k === 'str' ? `"${j.v}"` : j.k === 'chr' ? `'${j.v}'` : j.v; }
  attend(v: string, ou = '') {
    if (this.mange(v)) return;
    const g = this.j.k === 'fin' ? `expected '${v}' at end of input` : `expected '${v}' before '${this.j.v}'`;
    if (v === '}') throw new Erreur(this.av.l, 'il manque une accolade « } » à la fin : compte les { et les }', g);
    if (v === ';') {
      const indice = this.av.l === this.j.l && (this.av.k === 'str' || this.j.k === 'str') ? ' (ou un << entre les morceaux)' : '';
      throw new Erreur(this.av.l, `il manque « ; » après « ${this.montre(this.av)} »${indice}`, g);
    }
    throw new Erreur(this.j.k === 'fin' ? this.av.l : this.j.l, `il manque « ${v} »${ou ? ' ' + ou : ''} avant « ${this.montre()} »`, g);
  }
  n(k: string, j: Jeton, o: any = {}): N { return { k, l: j.l, p: j.p, f: this.av.f, ...o }; }
  texte(n: N) { return this.src.slice(n.p, n.f).replace(/\s+/g, ' '); }

  // ---- types
  /** Un type commence-t-il ici ? (const, int, std::string…) */
  typeIci(): boolean {
    let d = 0;
    if (this.est('const')) d++;
    if (this.est('std', d) && this.est('::', d + 1)) d += 2;
    const j = this.js[this.i + d];
    if (j.k !== 'id') return false;
    if (j.v === 'string') return d >= 2 || this.usingStd || this.importes.has('string') || this.js[this.i + d + 1].k === 'id';
    return TYPES.includes(j.v) || d > 0 && this.js[this.i + d + 1]?.k === 'id' && this.est('const');
  }
  /** `pointeur` : paramètre de fonction, où `float *t` est accepté (même sens que `float t[]`) */
  type(pointeur = false): { t: Type; c: boolean } {
    let c = this.mange('const');
    const j0 = this.j;
    const std = this.est('std') && this.est('::', 1);
    if (std) this.i += 2;
    const j = this.j;
    if (j.k === 'id' && NON_GERES[j.v]) throw new Erreur(j.l, `${NON_GERES[j.v]} : pas géré par ce simulateur (compile-le avec g++)`);
    if (j.k !== 'id' || !TYPES.includes(j.v)) {
      const s = proche(j.v, TYPES);
      throw new Erreur(j.l, `type inconnu : « ${j.v} »${s ? ` (tu voulais ${s} ?)` : ''}`, `'${j.v}' does not name a type`);
    }
    if (j.v === 'string' && !std && !this.usingStd && !this.importes.has('string')) throw new Erreur(j0.l, 'string est rangé dans std : écris std::string (ou ajoute using namespace std;)', "'string' was not declared in this scope; did you mean 'std::string'?");
    if (std && j.v !== 'string') throw new Erreur(j.l, `std::${j.v} n’existe pas : écris ${j.v}`, `'${j.v}' is not a member of 'std'`);
    this.i++;
    if (this.mange('const')) c = true;
    if (this.est('*') && !pointeur) throw new Erreur(this.j.l, 'les pointeurs ne sont pas gérés par ce simulateur');
    return { t: j.v as Type, c };
  }
  nom(quoi = 'un nom'): string {
    const j = this.j;
    if (j.k !== 'id') throw new Erreur(j.l, `${quoi} est attendu à la place de « ${this.montre()} »`, `expected unqualified-id before '${this.montre()}'`);
    if (MOTS.includes(j.v)) throw new Erreur(j.l, `« ${j.v} » est un mot réservé du C++ : choisis un autre nom`, `expected unqualified-id before '${j.v}'`);
    this.i++;
    return j.v;
  }

  // ---- programme
  programme() {
    const items: N[] = [];
    while (this.j.k !== 'fin') {
      const j = this.j;
      if (this.mange(';')) continue;
      if (this.mange('using')) { this.using(); continue; }
      if (j.v === '}' && j.k === 'op') throw new Erreur(j.l, 'cette accolade « } » ne ferme rien : il y en a une de trop', "expected declaration before '}' token");
      if (!this.typeIci()) {
        if (j.k === 'id' && NON_GERES[j.v]) this.type();
        if (j.k === 'id' && j.v === 'main') throw new Erreur(j.l, 'main a besoin de son type de retour : int main()', "ISO C++ forbids declaration of 'main' with no type");
        if (j.k === 'id' && (['cout', 'cin', 'std', 'if', 'while', 'for', 'return', 'switch', 'do'].includes(j.v) || this.est('(', 1) || this.est('=', 1))) throw new Erreur(j.l, `« ${j.v} » est en dehors de toute fonction : vérifie les accolades de main`, `'${j.v}' does not name a type`);
        const s = proche(j.v, [...TYPES, 'using', 'const']);
        throw new Erreur(j.l, `« ${this.montre()} » n’est pas un type connu${s ? ` (tu voulais ${s} ?)` : ''}`, `'${this.montre()}' does not name a type`);
      }
      const { t, c } = this.type();
      const jn = this.j;
      if (this.est('(', 1)) {
        const nom = this.nom('le nom de la fonction');
        this.i++;
        const params: N[] = [];
        if (this.est('void') && this.est(')', 1)) this.i++;
        if (!this.est(')')) do {
          const jp = this.j;
          if (!this.typeIci()) throw new Erreur(jp.l, `un paramètre s’écrit « type nom », par exemple int ${jp.k === 'id' ? jp.v : 'x'}`, `'${jp.v}' has not been declared`);
          const ty = this.type(true);
          // float *t : en paramètre, même sens que float t[] (l'adresse de la première case) ; seul t[i] est géré, pas *t
          const ptr = this.mange('*');
          if (ptr && this.est('*')) throw new Erreur(this.j.l, 'les pointeurs de pointeurs ne sont pas gérés par ce simulateur');
          const ref = this.mange('&');
          if (ptr && ref) throw new Erreur(jp.l, 'un paramètre tableau s’écrit float *t ou float t[], sans &');
          const np = this.j.k === 'id' ? this.nom() : '';
          let tab = ptr;
          if (ptr && this.est('[')) throw new Erreur(jp.l, 'choisis une écriture : float *t ou float t[], pas les deux');
          if (this.mange('[')) {
            // float t[] ou float t[12] : la taille est ignorée, le tableau est passé par adresse
            if (!this.est(']')) this.expr();
            this.attend(']', 'pour fermer les crochets du paramètre');
            if (this.est('[')) this.tableau2D();
            if (ref) throw new Erreur(jp.l, 'un paramètre tableau s’écrit sans & : float t[] (il est déjà passé par adresse)');
            tab = true;
          }
          params.push({ t: ty.t, c: ty.c, ref, nom: np, tab });
        } while (this.mange(','));
        this.attend(')', 'pour fermer la liste des paramètres');
        if (this.est('{')) items.push(this.n('fn', jn, { t, nom, params, corps: this.bloc() }));
        else { this.attend(';'); items.push(this.n('fn', jn, { t, nom, params, corps: null })); }
      } else items.push(this.declarations(t, c, j));
    }
    return items;
  }
  using() {
    if (this.mange('namespace')) {
      if (!this.mange('std')) throw new Erreur(this.j.l, 'on écrit using namespace std;', `'${this.j.v}' is not a namespace-name`);
      this.usingStd = true;
    } else { this.mange('std'); this.attend('::'); this.importes.add(this.j.v); this.i++; }
    this.attend(';');
  }
  tableau2D(): never { throw new Erreur(this.j.l, 'les tableaux à deux dimensions ne sont pas gérés par ce simulateur (compile-le avec g++)'); }
  /** Liste entre accolades : {1.5, 2.5} (la « { » est le jeton courant). */
  liste(): N {
    const j = this.j; this.attend('{');
    const elems: N[] = [];
    while (!this.est('}')) {
      if (this.est('{')) throw new Erreur(this.j.l, 'les tableaux à deux dimensions ne sont pas gérés par ce simulateur (compile-le avec g++)');
      elems.push(this.affect());
      if (!this.mange(',')) break;
    }
    this.attend('}', 'pour fermer la liste de valeurs');
    return this.n('liste', j, { elems });
  }
  declarations(t: Type, c: boolean, j: Jeton): N {
    const vars: N[] = [];
    do {
      const jn = this.j;
      if (this.est('&')) throw new Erreur(jn.l, 'les références ne sont gérées que pour les paramètres de fonction');
      const nom = this.nom('le nom de la variable');
      let init: N = null;
      if (this.mange('[')) {
        // tableau : nom[taille], la taille peut manquer si une liste { } suit
        const taille = this.est(']') ? null : this.expr();
        this.attend(']', 'pour fermer la taille du tableau');
        if (this.est('[')) this.tableau2D();
        if (this.mange('=')) {
          if (this.est('{')) init = this.liste();
          else if (this.j.k === 'str' && t === 'char') throw new Erreur(this.j.l, 'un texte dans un tableau de char (chaîne à la C) n’est pas géré par ce simulateur : utilise std::string');
          else init = this.affect();
        } else if (this.est('{')) init = this.liste();
        else if (this.est('(')) throw new Erreur(this.j.l, 'un tableau s’initialise avec une liste entre accolades : = {1, 2, 3}', 'array must be initialized with a brace-enclosed initializer');
        vars.push(this.n('v', jn, { nom, init, tab: true, taille }));
        continue;
      }
      if (this.mange('=')) {
        if (this.est('{')) { this.i++; init = this.affect(); this.attend('}'); } else init = this.affect();
      } else if (this.est('(')) {
        if (this.est(')', 1) || (this.i++, this.typeIci())) throw new Erreur(jn.l, 'on ne peut pas définir une fonction à l’intérieur d’une autre : vérifie que la } de la fonction précédente est bien là', "a function-definition is not allowed here before '{' token");
        init = this.affect(); this.attend(')');
      } else if (this.mange('{')) { init = this.est('}') ? null : this.affect(); this.attend('}'); }
      vars.push(this.n('v', jn, { nom, init }));
    } while (this.mange(','));
    this.attend(';');
    return this.n('decl', j, { t, c, vars });
  }
  bloc(): N {
    const j = this.j; this.attend('{');
    const corps: N[] = [];
    while (!this.est('}')) {
      if (this.j.k === 'fin') this.attend('}');
      corps.push(this.instr());
    }
    this.i++;
    return this.n('bloc', j, { corps });
  }
  cond(mot: string): N {
    if (!this.est('(')) throw new Erreur(this.j.l, `la condition de ${mot} se met entre parenthèses : ${mot} (…)`, `expected '(' before '${this.j.v}'`);
    this.i++;
    if (this.est(')')) throw new Erreur(this.j.l, `la condition de ${mot} est vide`, "expected primary-expression before ')' token");
    const e = this.expr();
    this.attend(')', `pour fermer la condition de ${mot}`);
    return e;
  }
  corpsDe(mot: string): N {
    if (this.est(';')) this.msgs.push({ g: 'avertissement', ligne: this.j.l, texte: `« ; » juste après ${mot} (…) : le bloc qui suit ne dépend plus du ${mot}`, gpp: `suggest braces around empty body in '${mot}' statement` });
    return this.instr();
  }
  instr(): N {
    const j = this.j;
    if (this.est('{')) return this.bloc();
    if (this.mange(';')) return this.n('vide', j);
    if (j.k === 'id') switch (j.v) {
      case 'if': {
        this.i++;
        const c = this.cond('if'), si = this.corpsDe('if');
        const sinon = this.mange('else') ? this.instr() : null;
        return this.n('if', j, { c, si, sinon });
      }
      case 'else': throw new Erreur(j.l, 'else sans if juste avant : il y a un « ; » après la condition du if, ou plusieurs instructions sans accolades', "'else' without a previous 'if'");
      case 'while': { this.i++; const c = this.cond('while'); return this.n('while', j, { c, corps: this.corpsDe('while') }); }
      case 'do': {
        this.i++;
        const corps = this.instr();
        if (!this.est('while')) throw new Erreur(this.j.l, 'un do { … } se termine par while (condition);', `expected 'while' before '${this.montre()}'`);
        this.i++;
        const jw = this.av, c = this.cond('while');
        this.attend(';');
        return this.n('do', j, { c, corps, lw: jw.l });
      }
      case 'for': {
        this.i++;
        this.attend('(');
        const init = this.est(';') ? (this.i++, null) : this.typeIci() ? (() => { const j1 = this.j, ty = this.type(); return this.declarations(ty.t, ty.c, j1); })() : (() => { const j1 = this.j, e = this.expr(); this.separateurFor(); return this.n('expr', j1, { e }); })();
        const c = this.est(';') ? null : this.expr();
        this.separateurFor();
        const pas = this.est(')') ? null : this.expr();
        this.attend(')', 'pour fermer le for');
        return this.n('for', j, { init, c, pas, corps: this.corpsDe('for') });
      }
      case 'switch': return this.switch();
      case 'case': case 'default': throw new Erreur(j.l, `${j.v} en dehors d’un switch : vérifie les accolades`, `case label '${j.v}' not within a switch statement`);
      case 'break': case 'continue': this.i++; this.attend(';'); return this.n(j.v, j);
      case 'return': { this.i++; const e = this.est(';') ? null : this.expr(); this.attend(';'); return this.n('return', j, { e }); }
      case 'using': this.i++; this.using(); return this.n('vide', j);
    }
    if (this.typeIci() && !(this.est('(', 1))) { const t = this.type(); return this.declarations(t.t, t.c, j); }
    if (j.k === 'id' && NON_GERES[j.v] && this.js[this.i + 1].k === 'id') this.type();
    // « Int x », « retrun 0 », « cout "texte" » : deux mots qui se suivent sans opérateur
    const s1 = this.js[this.i + 1];
    if (j.k === 'id' && !MOTS.includes(j.v) && s1.l === j.l && (s1.k === 'id' || s1.k === 'num')) {
      if (['cout', 'cin'].includes(j.v)) throw new Erreur(j.l, `il manque ${j.v === 'cout' ? '<<' : '>>'} après ${j.v}`, `expected ';' before '${s1.v}'`);
      const s = proche(j.v, MOTS);
      throw new Erreur(j.l, `« ${j.v} » n’existe pas${s ? ` (tu voulais ${s} ?)` : ''}`, `'${j.v}' was not declared in this scope`);
    }
    const e = this.expr();
    this.attend(';');
    return this.n('expr', j, { e });
  }
  separateurFor() {
    if (this.est(',') || this.est(')')) throw new Erreur(this.j.l, 'les trois parties du for sont séparées par des « ; »', `expected ';' before '${this.j.v}' token`);
    this.attend(';');
  }
  switch(): N {
    const j = this.j; this.i++;
    const e = this.cond('switch');
    if (!this.est('{')) throw new Erreur(this.j.l, 'le switch a besoin d’accolades { } autour de ses case', `expected '{' before '${this.montre()}'`);
    this.i++;
    const items: N[] = [];
    while (!this.est('}')) {
      const jc = this.j;
      if (jc.k === 'fin') this.attend('}');
      if (this.mange('case')) {
        const v = this.ternaire();
        if (!this.est(':')) throw new Erreur(this.av.l, `il manque « : » après case ${this.texte(v)}`, `expected ':' before '${this.montre()}'`);
        this.i++;
        items.push(this.n('case', jc, { e: v }));
      } else if (this.est('default')) {
        this.i++;
        if (!this.est(':')) throw new Erreur(this.av.l, 'il manque « : » après default', `expected ':' before '${this.montre()}'`);
        this.i++;
        items.push(this.n('defaut', jc));
      } else {
        if (!items.length) throw new Erreur(jc.l, 'une instruction du switch doit être après un case', 'statement will never be executed');
        items.push(this.instr());
      }
    }
    this.i++;
    return this.n('switch', j, { e, items });
  }

  // ---- expressions
  expr(): N {
    const j = this.j;
    let a = this.affect();
    while (this.est(',')) { this.i++; const b = this.affect(); a = this.n('virgule', j, { a, b }); }
    return a;
  }
  affect(): N {
    const j = this.j, a = this.ternaire();
    const op = this.j.v;
    if (this.j.k === 'op' && ['=', '+=', '-=', '*=', '/=', '%='].includes(op)) {
      const jo = this.j;
      this.i++;
      if (op === '=' && (this.est('>') || this.est('<')) && this.j.p === jo.f) throw new Erreur(jo.l, `« =${this.j.v} » n’existe pas : écris ${this.j.v}=`, `expected primary-expression before '${this.j.v}' token`);
      if (op === '=' && this.est('{')) throw new Erreur(jo.l, 'une liste entre accolades { } ne s’écrit qu’à la création du tableau : ensuite, on remplit case par case, t[i] = …', 'array type is not assignable');
      const b = this.affect();
      return this.n('aff', j, { op, a, b });
    }
    return a;
  }
  ternaire(): N {
    const j = this.j, c = this.binaire(0);
    if (!this.mange('?')) return c;
    const a = this.affect(); this.attend(':'); const b = this.affect();
    return this.n('tern', j, { c, a, b });
  }
  binaire(niv: number): N {
    const NIV = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    if (niv === NIV.length) return this.unaire();
    const j = this.j;
    let a = this.binaire(niv + 1);
    while (this.j.k === 'op' && NIV[niv].includes(this.j.v)) {
      const op = this.j.v; this.i++;
      const b = this.binaire(niv + 1);
      a = this.n('bin', j, { op, a, b });
    }
    return a;
  }
  unaire(): N {
    const j = this.j;
    if (j.k === 'op' && j.v === '*') throw new Erreur(j.l, 'l’écriture *t (pointeur) n’est pas gérée par ce simulateur : écris t[0], ou t[i] pour la case i', `'*' : pointeurs non gérés`);
    if (j.k === 'op' && ['-', '+', '!', '~'].includes(j.v)) { this.i++; const e = this.unaire(); return this.n('un', j, { op: j.v, e }); }
    if (j.k === 'op' && (j.v === '++' || j.v === '--')) { this.i++; const e = this.unaire(); return this.n('inc', j, { op: j.v, pre: true, e }); }
    if (this.est('(')) {
      const i0 = this.i; this.i++;
      if (this.typeIci()) { const { t } = this.type(); this.attend(')'); const e = this.unaire(); return this.n('cast', j, { t2: t, e }); }
      this.i = i0;
    }
    if (this.mange('sizeof')) {
      this.attend('(');
      if (this.typeIci()) { const { t } = this.type(); this.attend(')'); return this.n('sizeof', j, { t2: t }); }
      const e = this.expr(); this.attend(')');
      return this.n('sizeof', j, { e });
    }
    if (this.mange('static_cast')) { this.attend('<'); const { t } = this.type(); this.attend('>'); this.attend('('); const e = this.expr(); this.attend(')'); return this.n('cast', j, { t2: t, e }); }
    return this.suffixe();
  }
  args(): N[] {
    const a: N[] = [];
    if (!this.est(')')) do a.push(this.affect()); while (this.mange(','));
    this.attend(')');
    return a;
  }
  suffixe(): N {
    const j = this.j;
    let e = this.primaire();
    for (;;) {
      if (this.est('++') || this.est('--')) { const op = this.j.v; this.i++; e = this.n('inc', j, { op, pre: false, e }); }
      else if (this.mange('[')) { const x = this.expr(); this.attend(']'); e = this.n('idx', j, { o: e, x }); }
      else if (this.mange('.')) { const nom = this.j.v; this.i++; this.attend('('); e = this.n('meth', j, { o: e, nom, args: this.args() }); }
      else return e;
    }
  }
  primaire(): N {
    const j = this.j;
    if (j.k === 'num') {
      this.i++;
      const reelLit = /[.eE]/.test(j.v);
      return this.n('lit', j, { t: reelLit ? (/f$/i.test(j.v) ? 'float' : 'double') : 'int', v: /f$/i.test(j.v) && reelLit ? Math.fround(parseFloat(j.v)) : parseFloat(j.v) });
    }
    if (j.k === 'chr') {
      this.i++;
      const o = [...new TextEncoder().encode(j.v)];
      if (o.length > 1) {
        this.msgs.push({ g: 'avertissement', ligne: j.l, texte: `'${j.v}' contient plusieurs caractères : entre apostrophes, un seul (les textes vont entre guillemets)`, gpp: 'multi-character character constant' });
        return this.n('lit', j, { t: 'int', v: o.slice(-4).reduce((a, b) => (a << 8) | b, 0) });
      }
      return this.n('lit', j, { t: 'char', v: o[0] });
    }
    if (j.k === 'str') { let v = ''; while (this.j.k === 'str') { v += this.j.v; this.i++; } return this.n('lit', j, { t: 'cstr', v }); }
    if (this.mange('(')) { const e = this.expr(); this.attend(')'); return { ...e, p: j.p, f: this.av.f, paren: true }; }
    if (j.k === 'id') {
      if (j.v === 'true' || j.v === 'false') { this.i++; return this.n('lit', j, { t: 'bool', v: j.v === 'true' ? 1 : 0 }); }
      let std = false;
      if (j.v === 'std' && this.est('::', 1)) { this.i += 2; std = true; }
      else if (j.v === 'std' && this.est(':', 1)) throw new Erreur(j.l, 'std:: s’écrit avec deux fois deux-points (::)', "expected primary-expression before ':' token");
      const jn = this.j;
      if (TYPES.includes(jn.v) && this.est('(', 1)) { const { t } = this.type(); this.i++; const e = this.expr(); this.attend(')'); return this.n('cast', j, { t2: t, e }); }
      if (jn.k !== 'id' || (MOTS.includes(jn.v) && !std)) throw new Erreur(jn.l, `une valeur est attendue ici, pas « ${this.montre()} »`, `expected primary-expression before '${this.montre()}'`);
      if (NON_GERES[jn.v]) throw new Erreur(jn.l, `${NON_GERES[jn.v]} : pas géré par ce simulateur`);
      this.i++;
      const libre = std || this.usingStd || this.importes.has(jn.v);
      if (['cout', 'cerr', 'cin', 'endl'].includes(jn.v)) return this.n(jn.v === 'cerr' ? 'cout' : jn.v, j, { libre });
      if (this.mange('(')) return this.n('appel', j, { nom: jn.v, std, libre, args: this.args() });
      if (std) throw new Erreur(jn.l, `std::${jn.v} n’existe pas${proche(jn.v, ['cout', 'cin', 'endl', 'string']) ? ` (tu voulais std::${proche(jn.v, ['cout', 'cin', 'endl', 'string'])} ?)` : ''}`, `'${jn.v}' is not a member of 'std'`);
      return this.n('var', j, { nom: jn.v });
    }
    if (j.v === '>' || j.v === '<' || j.v === '=' || j.v === '==') throw new Erreur(j.l, `l’opérateur « ${j.v} » arrive au mauvais endroit${this.av.v === '=' || this.av.v === '!' ? ' (les comparaisons : == != < <= > >=)' : ''}`, `expected primary-expression before '${j.v}' token`);
    throw new Erreur(j.k === 'fin' || j.v === ';' || j.v === ')' || j.v === '}' ? this.av.l : j.l, `une valeur est attendue avant « ${this.montre()} »`, `expected primary-expression before '${this.montre()}' token`);
  }
}

// ------------------------------------------------------------------ Vérification
/** tab : nombre de cases d'un tableau (0 si c'est un paramètre float t[], dont la taille est inconnue). */
type Sym = { t: Type; c: boolean; cst?: number; tab?: number };
class Verif {
  a: Analyse; msgs: Msg[]; portees: Map<string, Sym>[] = [new Map()]; fns = new Map<string, N>(); ret: Type = 'int'; boucle = 0; sw = 0; toutes: N[] = [];
  includes: string[];
  constructor(a: Analyse, msgs: Msg[], includes: string[]) { this.a = a; this.msgs = msgs; this.includes = includes; }
  err(l: number, texte: string, gpp?: string) { if (this.msgs.filter((m) => m.g === 'erreur').length < 6 && !this.msgs.some((m) => m.ligne === l && m.texte === texte)) this.msgs.push({ g: 'erreur', ligne: l, texte, gpp }); }
  avert(l: number, texte: string, gpp?: string) { if (!this.msgs.some((m) => m.ligne === l && m.texte === texte)) this.msgs.push({ g: 'avertissement', ligne: l, texte, gpp }); }
  cherche(nom: string) { for (let i = this.portees.length - 1; i >= 0; i--) { const s = this.portees[i].get(nom); if (s) return s; } }
  noms() { return this.portees.flatMap((p) => [...p.keys()]); }
  ouvre(f: () => void) { this.portees.push(new Map()); f(); this.portees.pop(); }
  convertible(de: Type, vers: Type, init: boolean): boolean {
    if (de === vers) return true;
    if (NUM.includes(de) && NUM.includes(vers)) return true;
    if (vers === 'string') return de === 'cstr' || (!init && (de === 'char' || de === 'int'));
    if (vers === 'bool') return de === 'cstr' || de === 'istream' || de === 'ostream';
    return false;
  }
  programme(items: N[]) {
    this.toutes = items.filter((x) => x.k === 'fn');
    for (const it of items) {
      if (it.k === 'decl') { this.instr(it); continue; }
      const ex = this.fns.get(it.nom);
      if (ex && ex.corps && it.corps) this.err(it.l, `la fonction ${it.nom} est définie deux fois (déjà ligne ${ex.l})`, `redefinition of '${it.nom}'`);
      if (!ex || it.corps) this.fns.set(it.nom, it);
      if (!it.corps) continue;
      if (it.nom === 'main' && it.t !== 'int') this.err(it.l, 'main doit renvoyer un int', "'::main' must return 'int'");
      this.ret = it.t;
      this.ouvre(() => {
        for (const p of it.params) if (p.nom) this.portees[this.portees.length - 1].set(p.nom, { t: p.t, c: p.c, ...(p.tab ? { tab: 0 } : {}) });
        this.boucle = this.sw = 0;
        it.corps.corps.forEach((s: N) => this.instr(s));
      });
      if (it.t !== 'void' && it.nom !== 'main' && !this.aReturn(it.corps)) this.avert(it.l, `la fonction ${it.nom} annonce un ${it.t} mais ne contient aucun return`, 'no return statement in function returning non-void');
    }
    if (!this.msgs.some((m) => m.g === 'erreur')) {
      const m = this.fns.get('main');
      if (!m?.corps) {
        const s = proche('main', [...this.fns.keys()]);
        this.msgs.push({ g: 'liens', ligne: 0, texte: `aucune fonction main${s ? ` (« ${s} » est peut-être mal écrit)` : ''} : le compilateur a réussi, mais l’éditeur de liens ne sait pas où commencer`, gpp: "undefined reference to 'main'" });
      }
      for (const f of this.fns.values()) if (!f.corps && f.utile) this.msgs.push({ g: 'liens', ligne: f.l, texte: `${f.nom} est déclarée (prototype) mais jamais définie`, gpp: `undefined reference to '${f.nom}'` });
    }
  }
  aReturn(n: any): boolean {
    if (!n || typeof n !== 'object') return false;
    if (Array.isArray(n)) return n.some((x) => this.aReturn(x));
    return n.k === 'return' || Object.values(n).some((x) => typeof x === 'object' && this.aReturn(x));
  }
  condition(c: N, mot: string) {
    const t = this.expr(c);
    if (!t) return;
    if (t === 'string' || t === 'void' || t === 'manip' || t === 'ostream') this.err(c.l, `la condition du ${mot} doit être vraie ou fausse, pas de type ${nomG(t)}`, `could not convert '${this.a.texte(c)}' from '${nomG(t)}' to 'bool'`);
    if (c.k === 'aff' && c.op === '=' && !c.paren) this.avert(c.l, `« = » range une valeur, « == » compare : ici la condition vaut ce qui vient d’être rangé`, 'suggest parentheses around assignment used as truth value');
  }
  instr(s: N) {
    switch (s.k) {
      case 'bloc': this.ouvre(() => s.corps.forEach((x: N) => this.instr(x))); break;
      case 'decl':
        for (const v of s.vars) {
          if (s.t === 'void') this.err(v.l, `${v.nom} ne peut pas être de type void`, `variable or field '${v.nom}' declared void`);
          const p = this.portees[this.portees.length - 1];
          if (p.has(v.nom)) this.err(v.l, `${v.nom} est déjà déclarée dans ce bloc : pour la modifier, écris juste ${v.nom} = …;`, `redeclaration of '${nomG(s.t)} ${v.nom}'`);
          const sym: Sym = { t: s.t, c: s.c };
          if (v.tab) { this.declTableau(s, v, sym); p.set(v.nom, sym); continue; }
          if (v.init) {
            const t = this.expr(v.init);
            if (t) this.conversion(v.init, t, s.t, true);
            if (s.c) sym.cst = this.constante(v.init);
          } else if (s.c) this.err(v.l, `une constante doit recevoir sa valeur tout de suite : const ${s.t} ${v.nom} = …;`, `uninitialized 'const ${v.nom}'`);
          p.set(v.nom, sym);
        }
        break;
      case 'expr': {
        const t = this.expr(s.e);
        const inutile = (e: N): boolean => (e.k === 'bin' && !['ostream', 'istream'].includes(e.t)) || e.k === 'var' || e.k === 'lit' || e.k === 'virgule' && inutile(e.b);
        if (t && inutile(s.e)) this.avert(s.l, `cette ligne calcule ${this.a.texte(s.e).length > 40 ? 'une valeur' : `« ${this.a.texte(s.e)} »`} mais n’en fait rien${s.e.op === '==' ? ' (pour ranger, c’est un seul =)' : ''}`, 'statement has no effect');
        if (t === 'manip') this.avert(s.l, 'endl seul ne fait rien : cout << endl;', 'statement has no effect');
        break;
      }
      case 'if': this.condition(s.c, 'if'); this.ouvre(() => this.instr(s.si)); if (s.sinon) this.ouvre(() => this.instr(s.sinon)); break;
      case 'while': this.condition(s.c, 'while'); this.boucle++; this.ouvre(() => this.instr(s.corps)); this.boucle--; break;
      case 'do': this.boucle++; this.ouvre(() => this.instr(s.corps)); this.boucle--; this.condition(s.c, 'while'); break;
      case 'for': this.ouvre(() => {
        if (s.init) this.instr(s.init);
        if (s.c) this.condition(s.c, 'for');
        if (s.pas) this.expr(s.pas);
        this.boucle++; this.ouvre(() => this.instr(s.corps)); this.boucle--;
      }); break;
      case 'switch': {
        const t = this.expr(s.e);
        if (t && !ENTIERS.includes(t)) this.err(s.e.l, `switch compare des entiers ou des caractères, pas un ${nomG(t)} : utilise if / else if`, 'switch quantity not an integer');
        const vus = new Map<number, number>();
        let decl: N = null, defaut = 0;
        this.sw++;
        this.ouvre(() => {
          for (const it of s.items) {
            if (it.k === 'case' || it.k === 'defaut') {
              if (decl) { this.err(it.l, `la variable ${decl.vars[0].nom} est créée dans un case : entoure ce case d’accolades { }`, 'jump to case label'); decl = null; }
              if (it.k === 'defaut') { if (defaut++) this.err(it.l, 'un seul default par switch', 'multiple default labels in one switch'); continue; }
              const tc = this.expr(it.e);
              if (!tc) continue;
              const v = this.constante(it.e);
              if (tc === 'cstr' || tc === 'string') this.err(it.l, `case "…" est interdit : un case prend un entier ou un caractère entre apostrophes`, 'case label does not reduce to an integer constant');
              else if (v === undefined || !ENTIERS.includes(tc)) this.err(it.l, `la valeur d’un case doit être une constante entière (${this.a.texte(it.e)} n’en est pas une)`, `the value of '${this.a.texte(it.e)}' is not usable in a constant expression`);
              else {
                if (vus.has(v)) this.err(it.l, `case ${this.a.texte(it.e)} existe déjà (ligne ${vus.get(v)})`, 'duplicate case value');
                vus.set(v, it.l); it.v = v;
                if (t === 'char' && tc === 'int' && v >= 0 && v <= 9 && it.e.t === 'int') this.avert(it.l, `la variable est un char : case ${v} n’est pas case '${v}' (le caractère '${v}' vaut ${v + 48})`);
              }
            } else { this.instr(it); if (it.k === 'decl' && (it.t === 'string' || it.vars.some((v: N) => v.init))) decl = it; }
          }
        });
        this.sw--;
        break;
      }
      case 'break': if (!this.boucle && !this.sw) this.err(s.l, 'break ne s’utilise que dans une boucle ou un switch', 'break statement not within loop or switch'); break;
      case 'continue': if (!this.boucle) this.err(s.l, 'continue ne s’utilise que dans une boucle', 'continue statement not within a loop'); break;
      case 'return':
        if (s.e) {
          const t = this.expr(s.e);
          if (this.ret === 'void') this.err(s.l, 'une fonction void ne renvoie pas de valeur', "return-statement with a value, in function returning 'void'");
          else if (t) this.conversion(s.e, t, this.ret, true);
        } else if (this.ret !== 'void') this.err(s.l, `il faut renvoyer un ${this.ret} : return …;`, `return-statement with no value, in function returning '${this.ret}'`);
        break;
    }
  }
  /** Déclaration d'un tableau : taille constante, liste { } de valeurs. Range la taille dans v.n et sym.tab. */
  declTableau(s: N, v: N, sym: Sym) {
    let n: number | undefined;
    const ex = `${v.nom}[10]`;
    if (v.taille) {
      const tt = this.expr(v.taille);
      const k = this.constante(v.taille);
      if (!tt) n = undefined;
      else if (!ENTIERS.includes(tt)) this.err(v.l, `la taille d’un tableau est un nombre entier de cases, pas un ${nomG(tt)}`, `size of array '${v.nom}' has non-integral type '${nomG(tt)}'`);
      else if (k === undefined) this.err(v.l, `la taille du tableau ${v.nom} doit être connue avant l’exécution : un nombre, une constante #define ou const int (« ${this.a.texte(v.taille)} » n’en est pas une)`, `ISO C++ forbids variable length array '${v.nom}'`);
      else if (k <= 0) this.err(v.l, `un tableau a au moins une case : ${v.nom}[${k}] est impossible`, k < 0 ? `size of array '${v.nom}' is negative` : `zero-size array '${v.nom}'`);
      else n = k;
    } else if (v.init?.k === 'liste') {
      n = v.init.elems.length;
      if (!n) this.err(v.l, `${v.nom}[] = {} n’a aucune case : donne la taille entre les crochets, ${ex}`, `zero-size array '${v.nom}'`);
    } else this.err(v.l, `la taille du tableau ${v.nom} manque : écris-la entre les crochets, par exemple ${ex}`, `storage size of '${v.nom}' isn't known`);
    if (v.init && v.init.k !== 'liste') this.err(v.l, `un tableau s’initialise avec une liste entre accolades, par exemple ${v.nom}[3] = {0} (pour copier un tableau, il faut une boucle)`, 'array must be initialized with a brace-enclosed initializer');
    else if (v.init) {
      const elems: N[] = v.init.elems;
      if (n !== undefined && elems.length > n) this.err(v.l, `trop de valeurs : ${elems.length} valeurs pour les ${n} cases de ${v.nom}`, `too many initializers for '${nomG(s.t)} [${n}]'`);
      for (const x of elems) {
        const t = this.expr(x);
        if (!t || !this.conversion(x, t, s.t, true)) continue;
        // dans une liste { }, une conversion qui peut perdre de l'information est refusée (C++11)
        const cst = this.constante(x) !== undefined;
        if (ENTIERS.includes(s.t) && (t === 'float' || t === 'double')) this.err(x.l, `dans une liste { }, ${this.a.texte(x)} (un nombre à virgule) ne peut pas entrer dans une case ${s.t} : le compilateur refuse de perdre les décimales`, `narrowing conversion of '${this.a.texte(x)}' from '${t}' to '${s.t}'`);
        else if (!cst && ((s.t === 'float' && (t === 'double' || ENTIERS.includes(t))) || (s.t === 'double' && ENTIERS.includes(t)))) this.err(x.l, `dans une liste { }, seules des valeurs connues d’avance peuvent changer de type (${this.a.texte(x)} est un ${t}, la case un ${s.t}) : écris la valeur, ou remplis la case après la création`, `narrowing conversion of '${this.a.texte(x)}' from '${t}' to '${s.t}'`);
      }
    } else if (s.c) this.err(v.l, `un tableau constant doit recevoir ses valeurs tout de suite : const ${s.t} ${v.nom}[…] = {…};`, `uninitialized 'const ${v.nom}'`);
    v.n = n ?? 1;
    sym.tab = v.n;
  }
  /** Le nœud désigne-t-il un tableau (son nom seul, sans crochets) ? */
  estTab(e: N): boolean { return e?.k === 'var' && this.cherche(e.nom)?.tab !== undefined; }
  conversion(n: N, de: Type, vers: Type, init: boolean): boolean {
    if (this.convertible(de, vers, init)) return true;
    const aide = de === 'cstr' && vers === 'char' ? ' : un char s’écrit entre apostrophes \'A\'' : de === 'cstr' || de === 'string' ? ' : un texte n’est pas un nombre' : vers === 'string' && de === 'char' ? ' : mets des guillemets "…"' : vers === 'string' ? ' : mets le texte entre guillemets' : '';
    this.err(n.l, `impossible de ranger un ${nomG(de)} dans un ${nomG(vers)}${aide}`, de === 'cstr' ? `invalid conversion from 'const char*' to '${nomG(vers)}'` : `cannot convert '${nomG(de)}' to '${nomG(vers)}'`);
    return false;
  }
  constante(e: N): number | undefined {
    if (e.k === 'lit' && typeof e.v === 'number') return e.v;
    if (e.k === 'var') return this.cherche(e.nom)?.cst;
    if (e.k === 'un' && e.op === '-') { const v = this.constante(e.e); return v === undefined ? undefined : -v; }
    if (e.k === 'bin' && ['+', '-', '*'].includes(e.op)) { const a = this.constante(e.a), b = this.constante(e.b); return a === undefined || b === undefined ? undefined : e.op === '+' ? a + b : e.op === '-' ? a - b : a * b; }
    if (e.k === 'bin' && e.op === '/') { const a = this.constante(e.a), b = this.constante(e.b); return a === undefined || b === undefined || b === 0 ? undefined : ENTIERS.includes(e.t) ? Math.trunc(a / b) : a / b; }
  }
  modifiable(e: N, op: string): boolean {
    if (e.k === 'aff' || (e.k === 'inc' && e.pre)) return true;
    if (e.k === 'idx' && !e.tab && e.o.t !== 'string') return false;   // erreur déjà signalée sur les crochets ou le nom
    if (e.k === 'idx' && e.tab) {
      if (e.o.cst) { this.err(e.l, `${e.o.nom} est un tableau constant : ses cases ne peuvent pas changer`, `assignment of read-only location '${this.a.texte(e)}'`); return false; }
      return true;
    }
    if (e.k !== 'var') { this.err(e.l, `à gauche de ${op}, il faut une variable (une « left-value »), pas « ${this.a.texte(e)} »`, op.includes('=') ? 'lvalue required as left operand of assignment' : 'lvalue required as increment operand'); return false; }
    if (this.cherche(e.nom)?.c) { this.err(e.l, `${e.nom} est une constante : on ne peut pas la modifier`, `assignment of read-only variable '${e.nom}'`); return false; }
    return true;
  }
  bool(e: N, op: string) {
    const t = this.expr(e);
    if (!t) return;
    if (t === 'string' || t === 'void') this.err(e.l, `${op} relie des conditions (vrai / faux), pas un ${nomG(t)}`, `no match for 'operator${op}'`);
    if (e.k === 'lit' && e.t !== 'bool') this.avert(e.l, `${this.a.texte(e)} tout seul compte toujours comme ${e.v === 0 ? 'faux' : 'vrai'} : répète la comparaison (x == ${this.a.texte(e)})`);
  }
  /** Type de l'expression (undefined si une erreur a déjà été signalée). */
  expr(e: N, tabOk = false): Type | undefined {
    const t = this.expr0(e); e.t = t;
    if (t === 'tab' && !tabOk) {
      this.err(e.l, `${e.nom} est un tableau : on travaille sur une case à la fois, ${e.nom}[0], ${e.nom}[i]…`, `invalid use of array '${e.nom}'`);
      return undefined;
    }
    return t;
  }
  expr0(e: N): Type | undefined {
    switch (e.k) {
      case 'lit': return e.t;
      case 'var': {
        const s = this.cherche(e.nom);
        if (s && s.tab !== undefined) { e.te = s.t; e.taille = s.tab; e.cst = s.c; return 'tab'; }
        if (s) return s.t;
        if (this.fns.has(e.nom)) { this.err(e.l, `${e.nom} est une fonction : pour l’appeler, ajoute des parenthèses ${e.nom}()`, `invalid use of function '${e.nom}'`); return; }
        const m = proche(e.nom, [...this.noms(), ...MOTS, 'cout', 'cin', 'endl']);
        this.err(e.l, `« ${e.nom} » n’est pas déclarée${m ? ` (tu voulais ${m} ?)` : ' : crée la variable avant de t’en servir'}`, `'${e.nom}' was not declared in this scope${m ? `; did you mean '${m}'?` : ''}`);
        return;
      }
      case 'cout': case 'cin': case 'endl': {
        if (!this.includes.includes('iostream')) this.err(e.l, `${e.k} a besoin de #include <iostream> en haut du fichier`, `'${e.k}' ${e.libre ? "is not a member of 'std'" : 'was not declared in this scope'}`);
        else if (!e.libre) this.err(e.l, `${e.k} est rangé dans std : écris std::${e.k} (ou ajoute using namespace std;)`, `'${e.k}' was not declared in this scope; did you mean 'std::${e.k}'?`);
        return e.k === 'cout' ? 'ostream' : e.k === 'cin' ? 'istream' : 'manip';
      }
      case 'un': {
        if (e.op === '!') { this.bool(e.e, '!'); return 'bool'; }
        const t = this.expr(e.e);
        if (!t) return;
        if (!NUM.includes(t) || (e.op === '~' && !ENTIERS.includes(t))) { this.err(e.l, `${e.op} ne s’applique pas à un ${nomG(t)}`, `wrong type argument to unary '${e.op}'`); return; }
        return ENTIERS.includes(t) ? 'int' : t;
      }
      case 'inc': {
        const t = this.expr(e.e);
        if (!t || !this.modifiable(e.e, e.op)) return t;
        if (!NUM.includes(t)) { this.err(e.l, `${e.op} ne s’applique pas à un ${nomG(t)}`, `no match for 'operator${e.op}'`); return; }
        return t;
      }
      case 'cast': {
        const t = this.expr(e.e);
        if (!t) return e.t2;
        if (!(NUM.includes(t) && NUM.includes(e.t2)) && !(e.t2 === 'string' && (t === 'cstr' || t === 'string'))) this.err(e.l, `impossible de convertir un ${nomG(t)} en ${nomG(e.t2)}`, `invalid cast from type '${nomG(t)}' to type '${nomG(e.t2)}'`);
        return e.t2;
      }
      case 'sizeof':
        if (e.e && this.expr(e.e, true) === 'tab' && e.e.taille === 0) this.avert(e.l, `${e.e.nom} est un paramètre : la fonction n’a reçu que l’adresse du tableau, et sizeof(${e.e.nom}) donne la taille de cette adresse (8 octets), pas celle du tableau. Passe aussi le nombre de cases en paramètre`, `sizeof on array function parameter will return size of '${nomG(e.e.te)} *' instead of '${nomG(e.e.te)} []'`);
        return 'int';
      case 'virgule': this.expr(e.a); return this.expr(e.b);
      case 'tern': {
        this.bool(e.c, '?');
        const a = this.expr(e.a), b = this.expr(e.b);
        if (!a || !b) return;
        if (a === b) return a;
        if (NUM.includes(a) && NUM.includes(b)) return this.commun(a, b);
        if ([a, b].every((x) => x === 'string' || x === 'cstr')) return 'string';
        this.err(e.l, 'les deux valeurs de ?: doivent être du même type', `operands to '?:' have different types '${nomG(a)}' and '${nomG(b)}'`);
        return;
      }
      case 'aff': {
        if (this.estTab(e.a)) {
          this.expr(e.b, true);
          this.err(e.l, e.op === '=' ? `on ne peut pas copier ou remplir un tableau d’un coup avec = : il faut une boucle for, case par case (${e.a.nom}[i] = …)` : `${e.op} ne s’applique pas à un tableau entier : travaille case par case, ${e.a.nom}[i] ${e.op} …`, e.op === '=' ? 'invalid array assignment' : `invalid operands to binary expression ('${nomG(this.cherche(e.a.nom)!.t)} [${this.cherche(e.a.nom)!.tab}]')`);
          return;
        }
        const b = this.expr(e.b), a = this.expr(e.a);
        if (!this.modifiable(e.a, e.op)) return;
        if (!a || !b) return a;
        if (e.op === '=') { this.conversion(e.b, b, a, false); return a; }
        if (a === 'string' && e.op === '+=') { if (!['string', 'cstr', 'char'].includes(b)) this.conversion(e.b, b, 'string', true); return a; }
        if (!NUM.includes(a) || !NUM.includes(b)) { this.err(e.l, `${e.op} est impossible entre ${nomG(a)} et ${nomG(b)}`, `no match for 'operator${e.op}'`); return a; }
        if (e.op === '%=' && !(ENTIERS.includes(a) && ENTIERS.includes(b))) this.err(e.l, 'le reste % ne fonctionne qu’avec des entiers', `invalid operands of types '${a}' and '${b}' to binary 'operator%'`);
        return a;
      }
      case 'idx': {
        if (this.estTab(e.o)) {
          this.expr(e.o, true);
          const x = this.expr(e.x);
          if (x && !ENTIERS.includes(x)) this.err(e.l, `l’indice entre crochets est un numéro de case, donc un entier, pas un ${nomG(x)}`, `invalid types '${nomG(e.o.te)} [${e.o.taille}][${nomG(x)}]' for array subscript`);
          const k = x && ENTIERS.includes(x) ? this.constante(e.x) : undefined;
          if (k !== undefined && e.o.taille > 0 && (k < 0 || k >= e.o.taille)) this.avert(e.l, `la case ${e.o.nom}[${k}] n’existe pas : ${e.o.nom} a ${e.o.taille} case${e.o.taille > 1 ? 's' : ''}, numérotées de 0 à ${e.o.taille - 1}`, `array index ${k} is past the end of the array (that has type '${nomG(e.o.te)}[${e.o.taille}]')`);
          e.tab = true;
          return e.o.te;
        }
        const o = this.expr(e.o), x = this.expr(e.x);
        if (o && o !== 'string') this.err(e.l, `les crochets [ ] s’utilisent avec un tableau (ou un string) : ${this.a.texte(e.o)} n’en est pas un`, `invalid types '${nomG(o)}[int]' for array subscript`);
        if (x && !ENTIERS.includes(x)) this.err(e.l, 'l’indice entre crochets est un entier');
        return 'char';
      }
      case 'meth': {
        const o = this.expr(e.o);
        e.args.forEach((x: N) => this.expr(x));
        if (o === 'string' && ['length', 'size'].includes(e.nom)) return 'int';
        if (o === 'string' && e.nom === 'empty') return 'bool';
        if (o === 'istream' && ['fail', 'good', 'eof'].includes(e.nom)) return 'bool';
        if (o === 'istream' && ['ignore', 'clear'].includes(e.nom)) return 'void';
        if (o === 'istream' && e.nom === 'get') return 'int';
        if (o) this.err(e.l, `.${e.nom}() n’existe pas (ou n’est pas géré) pour un ${nomG(o)}`, `'class ${nomG(o)}' has no member named '${e.nom}'`);
        return;
      }
      case 'appel': return this.appel(e);
      case 'bin': return this.bin(e);
    }
  }
  appel(e: N): Type | undefined {
    const f = this.fns.get(e.nom);
    if (!f || e.std) {
      if (e.nom === 'getline') {
        const t = e.args.map((x: N) => this.expr(x));
        if (t[0] !== 'istream' || t[1] !== 'string' || t.length !== 2) this.err(e.l, 'getline s’écrit getline(cin, variable), avec un string', "no matching function for call to 'getline'");
        return 'istream';
      }
      if (e.nom === 'getchar') {
        if (!this.includes.some((x) => x === 'cstdio' || x === 'stdio.h')) this.avert(e.l, 'getchar vient de la bibliothèque <cstdio> : ajoute #include <cstdio> en haut du fichier (ça compile souvent sans, mais ce n’est pas garanti)', "'getchar' was not declared in this scope");
        return 'int';
      }
      if (MATHS[e.nom]) {
        const t = e.args.map((x: N) => this.expr(x));
        if (t.some((x: any) => x && !NUM.includes(x)) || t.length !== (e.nom === 'pow' ? 2 : 1)) this.err(e.l, `${e.nom} : mauvais paramètres`, `no matching function for call to '${e.nom}'`);
        return e.nom === 'abs' && ENTIERS.includes(t[0]) ? 'int' : 'double';
      }
      const plus = this.toutes.find((x) => x.nom === e.nom);
      const m = proche(e.nom, [...this.fns.keys(), ...MOTS]);
      if (plus) this.err(e.l, `${e.nom} est définie plus bas (ligne ${plus.l}) : le compilateur lit de haut en bas, ajoute son prototype avant cette ligne`, `'${e.nom}' was not declared in this scope`);
      else this.err(e.l, `la fonction « ${e.nom} » n’existe pas${m ? ` (tu voulais ${m} ?)` : ''}`, `'${e.nom}' was not declared in this scope`);
      return;
    }
    f.utile = true;
    if (e.args.length !== f.params.length) this.err(e.l, `${e.nom} attend ${f.params.length} paramètre${f.params.length > 1 ? 's' : ''}, tu en donnes ${e.args.length}`, `too ${e.args.length < f.params.length ? 'few' : 'many'} arguments to function '${e.nom}'`);
    e.args.forEach((x: N, i: number) => {
      const p = f.params[i];
      if (p?.tab) {
        if (!this.estTab(x)) {
          const t = this.expr(x);
          if (t) this.err(x.l, x.k === 'idx' ? `${e.nom} attend un tableau entier : donne seulement son nom, sans crochets (${this.a.texte(x)} est une seule case)` : `${e.nom} attend un tableau de ${nomG(p.t)} : donne le nom d’un tableau`, `invalid conversion from '${nomG(t)}' to '${nomG(p.t)}*'`);
          return;
        }
        this.expr(x, true);
        if (x.te !== p.t) this.err(x.l, `${e.nom} attend un tableau de ${nomG(p.t)}, et ${x.nom} est un tableau de ${nomG(x.te)}`, `cannot convert '${nomG(x.te)}*' to '${nomG(p.t)}*'`);
        else if (x.cst && !p.c) this.err(x.l, `${x.nom} est un tableau constant : le paramètre doit être déclaré const ${nomG(p.t)} ${p.nom}[]`, `invalid conversion from 'const ${nomG(p.t)}*' to '${nomG(p.t)}*'`);
        return;
      }
      const t = this.expr(x);
      if (!t || !p) return;
      if (p.ref && !p.c) { if (x.k !== 'var' && !(x.k === 'idx' && x.tab)) this.err(x.l, `${e.nom} reçoit ce paramètre par référence (&) : donne une variable`, 'cannot bind non-const lvalue reference'); else if (t !== p.t) this.err(x.l, `${e.nom} attend une variable de type ${nomG(p.t)}`, `cannot bind non-const lvalue reference of type '${nomG(p.t)}&'`); else this.modifiable(x, '='); }
      else this.conversion(x, t, p.t, true);
    });
    return f.t;
  }
  commun(a: Type, b: Type): Type { return a === 'double' || b === 'double' ? 'double' : a === 'float' || b === 'float' ? 'float' : 'int'; }
  bin(e: N): Type | undefined {
    if (e.op === '&&' || e.op === '||') { this.bool(e.a, e.op); this.bool(e.b, e.op); return 'bool'; }
    const tabA = this.estTab(e.a), tabB = this.estTab(e.b);
    if ((tabA || tabB) && ['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
      this.err(e.l, `on ne compare pas des tableaux avec ${e.op} (le C++ comparerait leurs adresses en mémoire) : compare-les case par case dans une boucle`, 'comparison between two arrays compare their addresses');
      return;
    }
    const a = this.expr(e.a);
    if (tabB && a === 'istream' && e.op === '>>') { this.err(e.b.l, `cin ne remplit pas un tableau d’un coup : lis une case à la fois, cin >> ${e.b.nom}[i], dans une boucle for`, `no match for 'operator>>' (operand types are 'std::istream' and '${nomG(this.cherche(e.b.nom)!.t)} [${this.cherche(e.b.nom)!.tab}]')`); return 'istream'; }
    if (tabB && a === 'ostream' && e.op === '<<') { this.err(e.b.l, `cout << ${e.b.nom} n’affiche pas les cases du tableau (en vrai, tu verrais une adresse mémoire comme 0x7ffd5e8c) : affiche-les une par une avec une boucle for`); return 'ostream'; }
    const b = this.expr(e.b);
    if (!a || !b) return a === 'ostream' || a === 'istream' ? a : undefined;
    const non = (aide = '') => { this.err(e.l, `« ${e.op} » est impossible entre ${nomG(a)} et ${nomG(b)}${aide}`, `no match for 'operator${e.op}' (operand types are '${nomG(a)}' and '${nomG(b)}')`); return undefined; };
    if (a === 'ostream') {
      if (e.op === '<<') { if (b === 'void') { this.err(e.b.l, `${this.a.texte(e.b)} ne renvoie rien (void) : impossible de l’afficher`, "no match for 'operator<<'"); } else if (b === 'ostream' || b === 'istream') non(' : il manque un « ; » entre les deux ?'); return 'ostream'; }
      if (e.op === '>>') return non(' : cout s’utilise avec <<');
      if (['<', '>', '<=', '>=', '==', '!='].includes(e.op)) return non(' : mets la comparaison entre parenthèses, cout << (a < b)');
      return non();
    }
    if (a === 'istream') {
      if (e.op === '>>') {
        if (b === 'manip') non(' : endl ne se lit pas');
        else if (e.b.k !== 'var' && !(e.b.k === 'idx' && e.b.tab)) this.err(e.b.l, `cin range ce qui est tapé dans une variable, pas dans « ${this.a.texte(e.b)} »`, `no match for 'operator>>' (operand types are 'std::istream' and '${nomG(b)}')`);
        else this.modifiable(e.b, '>>');
        return 'istream';
      }
      return non(e.op === '<<' ? ' : cin s’utilise avec >>' : '');
    }
    const texte = (t: Type) => t === 'string' || t === 'cstr';
    if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
      if (NUM.includes(a) && NUM.includes(b)) {
        if (['<', '>', '<=', '>='].includes(e.op) && e.a.k === 'bin' && !e.a.paren && ['<', '>', '<=', '>='].includes(e.a.op)) this.avert(e.l, `« ${this.a.texte(e)} » ne s’écrit pas comme en maths : il faut deux comparaisons reliées par &&`, "comparisons like 'X<=Y<=Z' do not have their mathematical meaning");
        return 'bool';
      }
      if (texte(a) && texte(b) && (a === 'string' || b === 'string')) return 'bool';
      if ((a === 'char' && b === 'cstr') || (a === 'cstr' && b === 'char')) { this.err(e.l, 'un char se compare avec un caractère entre apostrophes (\'A\'), pas avec un texte entre guillemets', 'ISO C++ forbids comparison between pointer and integer'); return; }
      return non(a === 'string' && b === 'char' ? ' : un string se compare avec un texte entre guillemets "A"' : '');
    }
    if (e.op === '+' && (a === 'string' || b === 'string')) { if ([a, b].every((t) => texte(t) || t === 'char')) return 'string'; return non(' : affiche-les plutôt l’un après l’autre avec <<'); }
    if (['+', '-', '*', '/', '%'].includes(e.op)) {
      if (!NUM.includes(a) || !NUM.includes(b)) return non(texte(a) || texte(b) ? ' : on ne calcule pas avec un texte' : '');
      if (e.op === '%' && !(ENTIERS.includes(a) && ENTIERS.includes(b))) { this.err(e.l, 'le reste % ne fonctionne qu’avec des entiers', `invalid operands of types '${a}' and '${b}' to binary 'operator%'`); return; }
      return this.commun(a, b);
    }
    if (!ENTIERS.includes(a) || !ENTIERS.includes(b)) return non(e.op === '<<' || e.op === '>>' ? ' : il manque peut-être cout ou cin au début' : '');
    return 'int';
  }
}

// ------------------------------------------------------------------ Exécution
/** Pour un tableau : tab = nombre de cases (0 pour un paramètre), v = les valeurs, ok = case initialisée ou non. */
type Boite = { n: string; t: Type; v: any; init: boolean; tab?: number; ok?: boolean[]; lien?: string };
const HASARD: Record<string, any> = { int: 21845, short: 4096, char: 64, bool: 1, float: 4.59163e-41, double: 6.95322e-310 };
const MAX_PAS = 60000, MAX_TRACE = 1500, MAX_SORTIE = 20000, MAX_APPELS = 300;

function convertir(v: any, de: Type, vers: Type): any {
  switch (vers) {
    case 'int': return typeof v === 'number' ? Math.trunc(v) | 0 : v;
    case 'short': return (Math.trunc(v) << 16) >> 16;
    case 'char': return (Math.trunc(v) << 24) >> 24;
    case 'bool': return typeof v === 'number' ? (v !== 0 ? 1 : 0) : v === false ? 0 : 1;
    case 'float': return Math.fround(v);
    case 'string': return de === 'char' || de === 'int' ? String.fromCharCode(v & 255) : v;
  }
  return v;
}
function afficher(v: any, t: Type): string {
  if (t === 'char') return String.fromCharCode(v & 255);
  if (t === 'float' || t === 'double') return reel(v);
  return String(v);
}
const montrer = (b: Boite): string => (b.ok ? `{${cases(b).map((c) => c.v).join(', ')}}` : !b.init ? '?' : b.t === 'string' ? `"${b.v}"` : b.t === 'char' ? `'${({ 10: '\\n', 9: '\\t', 0: '\\0' } as any)[b.v] ?? afficher(b.v, 'char')}'` : b.t === 'bool' ? (b.v ? 'true' : 'false') : afficher(b.v, b.t));
/** Les cases d'un tableau, comme montrer() les écrit. */
const cases = (b: Boite) => (b.v as any[]).map((v, i) => ({ v: montrer({ n: '', t: b.t, v, init: b.ok![i] }), init: b.ok![i] }));
/** Une case de tableau vue comme une boîte : lire et écrire passent par le tableau. */
function caseDe(b: Boite, i: number): Boite {
  return { n: `${b.n}[${i}]`, t: b.t, get v() { return b.v[i]; }, set v(x) { b.v[i] = x; }, get init() { return b.ok![i]; }, set init(x) { b.ok![i] = x; } };
}

class Machine {
  a: Analyse; msgs: Msg[]; fns: Map<string, N>; entree: string; pos = 0; echo = 0; echec = false;
  derniere: Boite | null = null;
  sortie: Seg[] = []; lg = 0; glob = new Map<string, Boite>(); cadres: { fn: string; p: Map<string, Boite>[] }[] = []; n = 0; pas: Pas[] = []; trace: boolean; fin: number | null = null; lgVue = 0; etat: Pas['cadres'] = [];
  constructor(a: Analyse, msgs: Msg[], fns: Map<string, N>, clavier: string[], trace: boolean) {
    this.a = a; this.msgs = msgs; this.fns = fns; this.trace = trace;
    this.entree = clavier.length ? clavier.join('\n') + '\n' : '';
  }
  ecrit(t: string, c: Seg['c'] = 'out') {
    if (!t) return;
    const d = this.sortie[this.sortie.length - 1];
    if (d && d.c === c) d.t += t; else this.sortie.push({ t, c });
    this.lg += t.length;
    if (this.lg > MAX_SORTIE) throw new Erreur(this.lgVue, 'trop d’affichage : boucle infinie probable, arrêt de sécurité', undefined, 'execution');
  }
  etape(l: number, compte = true): Pas {
    this.lgVue = l;
    if (compte && ++this.n > MAX_PAS) throw new Erreur(l, `boucle infinie probable : arrêt de sécurité après ${MAX_PAS.toLocaleString('fr-FR')} instructions. La condition devient-elle fausse un jour ?`, undefined, 'execution');
    if (!this.trace) return { ligne: l, sortie: 0, cadres: [] };
    if (this.pas.length >= MAX_TRACE) throw new Erreur(l, `pas à pas arrêté après ${MAX_TRACE} étapes (boucle très longue ou infinie)`, undefined, 'execution');
    const p: Pas = { ligne: l, sortie: this.lg, cadres: this.photo() };
    this.pas.push(p);
    return p;
  }
  photo() {
    const vars = (m: Map<string, Boite>[]) => m.flatMap((x) => [...x.values()]).map((b): Case => (b.ok
      ? { n: b.n, t: `${b.t}[${b.lien ? '' : b.tab}]${b.lien ? ` = ${b.lien}` : ''}`, v: montrer(b), init: true, cases: cases(b) }
      : { n: b.n, t: b.t, v: montrer(b), init: b.init }));
    const g = vars([this.glob]);
    return [...(g.length ? [{ fn: 'global', vars: g }] : []), ...this.cadres.map((c) => ({ fn: c.fn, vars: vars(c.p) }))];
  }
  boite(nom: string): Boite {
    const c = this.cadres[this.cadres.length - 1];
    if (c) for (let i = c.p.length - 1; i >= 0; i--) { const b = c.p[i].get(nom); if (b) return b; }
    return this.glob.get(nom)!;
  }
  lire(b: Boite, l: number) {
    if (!b.init) {
      const texte = `${b.n} est lue sans avoir reçu de valeur : le résultat est imprévisible`;
      if (!this.msgs.some((m) => m.texte === texte)) this.msgs.push({ g: 'avertissement', ligne: l, texte, gpp: `'${b.n}' is used uninitialized` });
    }
    return b.v;
  }
  portee() { const c = this.cadres[this.cadres.length - 1]; return c ? c.p[c.p.length - 1] : this.glob; }
  /** La case t[i], après vérification de l'indice (en vrai C++, rien n'est vérifié). */
  caseTab(e: N, ecrire: boolean): Boite {
    const b = this.boite(e.o.nom), i = this.expr(e.x), n = b.v.length;
    if (!(i >= 0 && i < n)) throw new Erreur(e.l, `indice ${i} hors du tableau ${b.n} (indices 0 à ${n - 1}) : en vrai C++, le programme ${ecrire ? 'écrirait par-dessus une autre donnée' : 'lirait n’importe quoi'} ou planterait`, undefined, 'execution');
    return (this.derniere = caseDe(b, i));
  }
  ouvre<T>(f: () => T): T { const c = this.cadres[this.cadres.length - 1]; c.p.push(new Map()); try { return f(); } finally { c.p.pop(); } }

  // ---- clavier
  voir(i = this.pos): string {
    if (i >= this.echo) {
      if (this.echo >= this.entree.length) throw new Arret('attente');
      const f = this.entree.indexOf('\n', this.echo) + 1;
      this.ecrit(this.entree.slice(this.echo, f), 'in');
      this.echo = f;
    }
    return this.entree[i];
  }
  lireCin(b: Boite, l: number) {
    if (this.echec) return;
    while (/\s/.test(this.voir())) this.pos++;
    const ligne = this.entree.slice(this.pos, this.echo);
    const motif: Record<string, RegExp> = { int: /^[+-]?\d+/, short: /^[+-]?\d+/, bool: /^[+-]?\d+/, float: /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/, double: /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/, char: /^\S/, string: /^\S+/ };
    const m = ligne.match(motif[b.t]);
    b.init = true;
    if (!m) {
      this.echec = true; b.v = 0;
      this.msgs.push({ g: 'avertissement', ligne: l, texte: `cin attendait un ${b.t} pour ${b.n} et a trouvé « ${ligne.trim()} » : la lecture échoue, ${b.n} vaut 0, le texte reste en attente et les cin suivants ne lisent plus rien tant que std::cin.clear() n’est pas appelé` });
      return;
    }
    this.pos += m[0].length;
    if (b.t === 'string') b.v = m[0];
    else if (b.t === 'char') b.v = m[0].charCodeAt(0);
    else if (b.t === 'bool') { const x = Number(m[0]); b.v = x ? 1 : 0; if (x !== 0 && x !== 1) this.echec = true; }
    else if (b.t === 'int' || b.t === 'short') {
      const x = Number(m[0]), M = b.t === 'int' ? 2147483647 : 32767;
      b.v = Math.max(-M - 1, Math.min(M, x));
      if (x !== b.v) { this.echec = true; this.msgs.push({ g: 'avertissement', ligne: l, texte: `${m[0]} est trop grand pour un ${b.t} : la lecture échoue` }); }
    } else {
      b.v = convertir(Number(m[0]), 'double', b.t);
      // trop grand pour le type : la lecture échoue (comme clang++ / libc++, la valeur affichée est inf)
      if (!Number.isFinite(b.v)) { this.echec = true; this.msgs.push({ g: 'avertissement', ligne: l, texte: `${m[0]} est trop grand pour un ${b.t} : la lecture échoue` }); }
    }
  }

  // ---- instructions : renvoie undefined, 'break', 'continue' ou { r }
  bloc(liste: N[]): any { for (const s of liste) { const r = this.instr(s); if (r) return r; } }
  note(p: Pas, t: string) { p.note = t; }
  test(c: N, l: number, quoi: string, oui: string, non: string): boolean {
    const p = this.etape(l);
    const v = convertir(this.expr(c), c.t, 'bool') === 1;
    p.note = `${quoi} ${this.a.texte(c).replace(/^\((.*)\)$/, '$1')} → ${v ? 'vrai' : 'faux'} : ${v ? oui : non}`;
    return v;
  }
  instr(s: N): any {
    switch (s.k) {
      case 'vide': return;
      case 'bloc': return this.ouvre(() => this.bloc(s.corps));
      case 'decl': {
        const p = this.etape(s.l);
        for (const v of s.vars) {
          if (v.tab) {
            // tableau : cases sans valeur (locales), à zéro (globales ou liste { }), ou remplies par la liste
            const vide = !v.init && this.cadres.length && s.t !== 'string';
            const b: Boite = { n: v.nom, t: s.t, tab: v.n, init: true, v: Array(v.n).fill(s.t === 'string' ? '' : vide ? HASARD[s.t] : 0), ok: Array(v.n).fill(!vide) };
            if (v.init) v.init.elems.forEach((x: N, i: number) => { b.v[i] = convertir(this.expr(x), x.t, s.t); });
            this.portee().set(v.nom, b);
            continue;
          }
          const b: Boite = { n: v.nom, t: s.t, v: s.t === 'string' ? '' : HASARD[s.t], init: s.t === 'string' || !this.cadres.length };
          if (!v.init && !this.cadres.length && s.t !== 'string') b.v = 0;
          if (v.init) { b.v = convertir(this.expr(v.init), v.init.t, s.t); b.init = true; }
          this.portee().set(v.nom, b);
        }
        const d = s.vars.map((v: N) => this.boite(v.nom));
        p.note = d.map((b: Boite) => b.ok ? `création du tableau ${b.n} : ${b.tab} case${b.tab! > 1 ? 's' : ''} de type ${b.t}, indices 0 à ${b.tab! - 1}${b.ok.every(Boolean) ? ` ; ${montrer(b)}` : ', cases sans valeur'}` : `création de ${b.n} (${b.t})${b.init ? ` avec ${montrer(b)}` : ', sans valeur'}`).join(' ; ');
        return;
      }
      case 'expr': {
        const p = this.etape(s.l), avant = this.lg;
        this.derniere = null;
        const r = this.expr(s.e);
        if (s.e.k === 'aff' && s.e.a.k === 'var') p.note = `${s.e.a.nom} reçoit ${montrer(this.boite(s.e.a.nom))}`;
        else if (s.e.k === 'aff' && s.e.a.tab && this.derniere) p.note = `la case ${this.derniere.n} reçoit ${montrer(this.derniere)}`;
        else if (s.e.k === 'inc' && s.e.e.k === 'var') p.note = `${s.e.e.nom} passe à ${montrer(this.boite(s.e.e.nom))}`;
        else if (s.e.k === 'inc' && s.e.e.tab && this.derniere) p.note = `la case ${this.derniere.n} passe à ${montrer(this.derniere)}`;
        else if (s.e.t === 'istream' && this.derniere) p.note = `${this.lg > avant ? 'lecture au clavier' : 'lecture de ce qui a déjà été tapé'} : la case ${this.derniere.n} reçoit ${montrer(this.derniere)}`;
        else if (s.e.t === 'ostream') p.note = 'affichage';
        else if (s.e.t === 'istream') p.note = this.lg > avant ? 'lecture au clavier' : 'lecture de ce qui a déjà été tapé';
        void r;
        return;
      }
      case 'if':
        if (this.test(s.c, s.l, 'if :', 'on entre dans le bloc', s.sinon ? 'on va au else' : 'on saute le bloc')) return this.ouvre(() => this.instr(s.si));
        if (s.sinon) return this.ouvre(() => this.instr(s.sinon));
        return;
      case 'while':
        while (this.test(s.c, s.l, 'while :', 'on fait un tour', 'la boucle est finie')) {
          const r = this.ouvre(() => this.instr(s.corps));
          if (r === 'break') break;
          if (r && r !== 'continue') return r;
        }
        return;
      case 'do':
        do {
          const r = this.ouvre(() => this.instr(s.corps));
          if (r === 'break') break;
          if (r && r !== 'continue') return r;
        } while (this.test(s.c, s.lw, 'while :', 'on refait un tour', 'la boucle est finie'));
        return;
      case 'for': return this.ouvre(() => {
        if (s.init) this.instr(s.init);
        while (s.c ? this.test(s.c, s.l, 'for, test :', 'on fait un tour', 'la boucle est finie') : (this.etape(s.l), true)) {
          const r = this.ouvre(() => this.instr(s.corps));
          if (r === 'break') break;
          if (r && r !== 'continue') return r;
          if (s.pas) { const p = this.etape(s.l); this.expr(s.pas); p.note = `fin du tour : ${this.a.texte(s.pas)}`; }
        }
      });
      case 'switch': {
        const p = this.etape(s.l);
        const v = this.expr(s.e);
        let i = s.items.findIndex((x: N) => x.k === 'case' && x.v === v);
        const trouve = i >= 0;
        if (!trouve) i = s.items.findIndex((x: N) => x.k === 'defaut');
        p.note = `switch : ${this.a.texte(s.e)} vaut ${s.e.t === 'char' ? `'${afficher(v, 'char')}'` : v} → ${trouve ? `on saute à case ${this.a.texte(s.items[i].e)}` : i >= 0 ? 'aucun case ne correspond, on va à default' : 'aucun case ne correspond, on sort'}`;
        if (i < 0) return;
        return this.ouvre(() => {
          const r = this.bloc(s.items.slice(i).filter((x: N) => x.k !== 'case' && x.k !== 'defaut'));
          return r === 'break' ? undefined : r;
        });
      }
      case 'break': this.etape(s.l).note = 'break : on sort'; return 'break';
      case 'continue': this.etape(s.l).note = 'continue : tour suivant'; return 'continue';
      case 'return': {
        const p = this.etape(s.l);
        const ret = this.fns.get(this.cadres[this.cadres.length - 1].fn)!.t as Type;
        const v = s.e ? convertir(this.expr(s.e), s.e.t, ret) : undefined;
        p.note = s.e ? `return : la fonction renvoie ${montrer({ n: '', t: ret, v, init: true })}` : 'return : fin de la fonction';
        return { r: v };
      }
    }
  }
  appel(f: N, args: N[], l: number): any {
    if (this.cadres.length >= MAX_APPELS) throw new Erreur(l, `${f.nom} s’appelle elle-même sans fin : la pile déborde`, 'Segmentation fault', 'execution');
    const p = new Map<string, Boite>();
    f.params.forEach((q: N, i: number) => {
      // tableau : la fonction reçoit l'adresse, donc travaille sur les cases de l'appelant
      if (q.tab) { const b = this.boite(args[i].nom); p.set(q.nom || ` ${i}`, new Proxy(b, { get: (o: any, k) => (k === 'n' ? q.nom : k === 'lien' ? o.n : o[k]) })); }
      else if (q.ref && (args[i].k === 'var' || args[i].tab)) { const b = this.cible(args[i]); p.set(q.nom, new Proxy(b, { get: (o: any, k) => (k === 'n' ? q.nom : o[k]) })); }
      else p.set(q.nom || ` ${i}`, { n: q.nom, t: q.t, v: convertir(this.expr(args[i]), args[i].t, q.t), init: true });
    });
    this.cadres.push({ fn: f.nom, p: [p, new Map()] });
    const r = this.bloc(f.corps.corps);
    if (this.trace && f.nom === 'main') this.etat = this.photo();
    this.cadres.pop();
    if (f.t !== 'void' && f.nom !== 'main' && r?.r === undefined) throw new Erreur(f.l, `${f.nom} s’est terminée sans return : elle devait renvoyer un ${f.t}`, undefined, 'execution');
    return r?.r;
  }
  range(b: Boite, v: any, de: Type) { b.v = convertir(v, de, b.t); b.init = true; return b.v; }
  arith(op: string, x: any, y: any, t: Type, l: number): any {
    if (t === 'string') return x + y;
    if (t === 'int') {
      switch (op) {
        case '+': return (x + y) | 0;
        case '-': return (x - y) | 0;
        case '*': return Math.imul(x, y);
        case '/': case '%':
          if (y === 0) throw new Erreur(l, 'division entière par zéro : le programme s’arrête brutalement', 'Floating point exception (core dumped)', 'execution');
          return op === '/' ? Math.trunc(x / y) | 0 : x % y | 0;
        case '&': return x & y; case '|': return x | y; case '^': return x ^ y; case '<<': return x << y; case '>>': return x >> y;
      }
    }
    const r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x / y;
    return t === 'float' ? Math.fround(r) : r;
  }
  expr(e: N): any {
    switch (e.k) {
      case 'lit': return e.v;
      case 'var': return this.lire(this.boite(e.nom), e.l);
      case 'cout': return null;
      case 'cin': return !this.echec;
      case 'endl': return '\n';
      case 'sizeof': return e.e?.t === 'tab' ? (e.e.taille ? e.e.taille * OCTETS[e.e.te] : 8) : OCTETS[e.t2 ?? e.e.t] ?? (e.e?.t === 'cstr' ? octetsTexte(e.e.v) + 1 : 4);
      case 'cast': return convertir(this.expr(e.e), e.e.t, e.t2);
      case 'virgule': this.expr(e.a); return this.expr(e.b);
      case 'tern': { const c = convertir(this.expr(e.c), e.c.t, 'bool'), x = c ? e.a : e.b; return convertir(this.expr(x), x.t, e.t); }
      case 'un': {
        const v = this.expr(e.e);
        if (e.op === '!') return convertir(v, e.e.t, 'bool') ? 0 : 1;
        if (e.op === '~') return ~v;
        return e.op === '-' ? (e.t === 'int' ? -v | 0 : -v) : v;
      }
      case 'inc': {
        const b = this.cible(e.e), old = this.lire(b, e.l);
        this.range(b, old + (e.op === '++' ? 1 : -1), 'double');
        return e.pre ? b.v : old;
      }
      case 'aff': {
        const v = this.expr(e.b), b = this.cible(e.a);
        if (e.op === '=') return this.range(b, v, e.b.t);
        const old = this.lire(b, e.l), op = e.op[0];
        if (b.t === 'string') return this.range(b, old + convertir(v, e.b.t, 'string'), 'string');
        const t: Type = [b.t, e.b.t].includes('double') ? 'double' : [b.t, e.b.t].includes('float') ? 'float' : 'int';
        return this.range(b, this.arith(op, old, v, t, e.l), t);
      }
      case 'idx': {
        if (e.tab) { const c = this.caseTab(e, false); return this.lire(c, e.l); }
        const s = this.expr(e.o), i = this.expr(e.x);
        if (i < 0 || i >= s.length) throw new Erreur(e.l, `le texte a ${s.length} caractère${s.length > 1 ? 's' : ''} : l’indice ${i} n’existe pas (de 0 à ${s.length - 1})`, undefined, 'execution');
        return s.charCodeAt(i);
      }
      case 'meth': return this.methode(e);
      case 'appel': {
        const f = this.fns.get(e.nom);
        if (f && !e.std) return this.appel(f, e.args, e.l);
        // getchar vient du C : il lit le caractère suivant même si un cin a échoué avant
        if (e.nom === 'getchar') { const c = this.voir(); this.pos++; return c.charCodeAt(0); }
        if (e.nom === 'getline') {
          const b = this.boite(e.args[1].nom);
          if (this.echec) return null;
          this.voir();
          const f2 = this.entree.indexOf('\n', this.pos);
          this.range(b, this.entree.slice(this.pos, f2), 'string'); this.pos = f2 + 1;
          return null;
        }
        const v = MATHS[e.nom](...e.args.map((x: N) => this.expr(x)));
        return e.t === 'int' ? v | 0 : v;
      }
      case 'bin': return this.bin(e);
    }
  }
  cible(e: N): Boite {
    if (e.k === 'var') return this.boite(e.nom);
    if (e.k === 'idx' && e.tab) return this.caseTab(e, true);
    this.expr(e);
    return this.cible(e.k === 'aff' ? e.a : e.e);
  }
  methode(e: N): any {
    if (e.o.t === 'string') {
      const s = this.expr(e.o);
      return e.nom === 'empty' ? (s === '' ? 1 : 0) : octetsTexte(s);
    }
    switch (e.nom) {
      case 'fail': return this.echec ? 1 : 0;
      case 'good': return this.echec ? 0 : 1;
      // le clavier du site ne se ferme jamais (pas de Ctrl+D) : la fin de l'entrée n'est jamais atteinte
      case 'eof': return 0;
      case 'clear': this.echec = false; return;
      case 'get': { const c = this.voir(); this.pos++; return c.charCodeAt(0); }
      case 'ignore': {
        if (this.echec) return;
        const n = e.args[0] ? this.expr(e.args[0]) : 1, d = e.args[1] ? this.expr(e.args[1]) : -1;
        for (let i = 0; i < n; i++) { const c = this.voir(); this.pos++; if (c.charCodeAt(0) === d) break; if (this.pos >= this.entree.length && d < 0) break; }
      }
    }
  }
  bin(e: N): any {
    if (e.op === '&&') return convertir(this.expr(e.a), e.a.t, 'bool') && convertir(this.expr(e.b), e.b.t, 'bool');
    if (e.op === '||') return convertir(this.expr(e.a), e.a.t, 'bool') || convertir(this.expr(e.b), e.b.t, 'bool');
    if (e.t === 'ostream') { this.expr(e.a); const v = this.expr(e.b); this.ecrit(e.b.t === 'manip' ? '\n' : afficher(v, e.b.t)); return null; }
    if (e.t === 'istream') { this.expr(e.a); this.lireCin(this.cible(e.b), e.b.l); return this.echec ? false : true; }
    let x = this.expr(e.a), y = this.expr(e.b);
    if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
      // comme g++ : float comparé à double se fait en double (0.1f n'est pas 0.1)
      switch (e.op) { case '==': return x === y ? 1 : 0; case '!=': return x !== y ? 1 : 0; case '<': return x < y ? 1 : 0; case '>': return x > y ? 1 : 0; case '<=': return x <= y ? 1 : 0; default: return x >= y ? 1 : 0; }
    }
    if (e.t === 'string') { x = convertir(x, e.a.t, 'string'); y = convertir(y, e.b.t, 'string'); }
    else if (e.t === 'float') { x = Math.fround(x); y = Math.fround(y); }
    return this.arith(e.op, x, y, e.t, e.l);
  }
}

// ------------------------------------------------------------------ Point d'entrée
export function compiler(source: string): { messages: Msg[]; ok: boolean; a?: Analyse; items?: N[]; fns?: Map<string, N> } {
  const messages: Msg[] = [], includes: string[] = [];
  try {
    const js = decouper(source.replace(/\r/g, '').replace(/ /g, ' '), new Map(), includes);
    const a = new Analyse(source.replace(/\r/g, '').replace(/ /g, ' '), js, messages);
    const items = a.programme();
    const v = new Verif(a, messages, includes);
    v.programme(items);
    return { messages, ok: !messages.some((m) => m.g === 'erreur' || m.g === 'liens'), a, items, fns: v.fns };
  } catch (e) {
    if (!(e instanceof Erreur)) throw e;
    messages.push(e.msg);
    return { messages, ok: false };
  }
}

export function executer(source: string, clavier: string[] = [], options: { trace?: boolean } = {}): Resultat {
  const c = compiler(source);
  const vide: Resultat = { messages: c.messages, sortie: [], texte: '', code: null, attente: false, pas: [] };
  if (!c.ok) return vide;
  const m = new Machine(c.a!, c.messages, c.fns!, clavier, !!options.trace);
  let code: number | null = null, attente = false;
  try {
    for (const it of c.items!) if (it.k === 'decl') m.instr(it);
    const main = c.fns!.get('main')!;
    code = (m.appel(main, [], main.l) ?? 0) & 255;
    // Dernier pas : l'état final, une fois main terminée
    if (options.trace) m.pas.push({ ligne: 0, sortie: m.lg, cadres: m.etat, note: code ? `fin du programme, code de retour ${code}` : 'fin du programme' });
  } catch (e) {
    if (e instanceof Arret) { attente = true; if (options.trace) m.pas.push({ ligne: m.lgVue, sortie: m.lg, cadres: m.photo(), note: 'le programme attend une saisie : ajoute une ligne dans « Clavier »' }); }
    else if (e instanceof Erreur) { c.messages.push(e.msg); if (options.trace) m.pas.push({ ligne: e.msg.ligne, sortie: m.lg, cadres: m.photo(), note: e.msg.texte }); }
    else throw e;
  }
  return { messages: c.messages, sortie: m.sortie, texte: m.sortie.filter((s) => s.c === 'out').map((s) => s.t).join(''), code, attente, pas: m.pas };
}

/** Ligne de compte rendu, dans le style de g++. */
export const phrase = (m: Msg, fichier = 'programme.cpp') =>
  m.g === 'execution' ? `Erreur à l’exécution${m.ligne ? ` (ligne ${m.ligne})` : ''} : ${m.texte}`
  : m.g === 'liens' ? `Édition des liens : erreur : ${m.texte}`
  : `${fichier}:${m.ligne}: ${m.g} : ${m.texte}`;
