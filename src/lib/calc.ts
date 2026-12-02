/**
 * Mini calcul : lit une expression écrite « comme sur papier » (3x^2-4, xe^(-2x), sqrt(2)/2, 2ln(x)…)
 * et l'évalue en réel (graphes) ou en complexe (réponses tapées dans les tests blancs).
 * Pas de eval : petit analyseur maison, utilisable au build comme dans le navigateur.
 */
export type C = { re: number; im: number };
type Noeud =
  | { t: 'n'; v: number } | { t: 'v'; nom: string }
  | { t: 'op'; op: string; a: Noeud; b: Noeud } | { t: 'neg'; a: Noeud } | { t: 'f'; nom: string; a: Noeud };

const FONCTIONS = ['sqrt', 'conj', 'exp', 'cos', 'sin', 'tan', 'abs', 'arg', 'ln'];

/** Écritures équivalentes : « − », « × », « , » décimale, « √ », « π », « ² », crochets… */
export function nettoyer(s: string): string {
  return s
    .replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/\*\*/g, '^')
    .replace(/(\d),(?=\d)/g, '$1.').replace(/[{[]/g, '(').replace(/[}\]]/g, ')')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)').replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([a-z])/g, 'sqrt($1)')
    .replace(/racine/gi, 'sqrt').replace(/\bRe\b/g, 're');
}

function jetons(src: string): string[] {
  const s = nettoyer(src);
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const nb = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (nb) { out.push(nb[0]); i += nb[0].length; continue; }
    if (/[a-z]/i.test(c)) {
      const reste = s.slice(i).toLowerCase();
      const f = FONCTIONS.find((x) => reste.startsWith(x));
      if (f) { out.push(f); i += f.length; continue; }
      if (reste.startsWith('pi')) { out.push('pi'); i += 2; continue; }
      out.push(c.toLowerCase()); i++; continue;
    }
    if ('+-*/^()|'.includes(c)) { out.push(c); i++; continue; }
    throw new Error(`caractère inattendu : ${c}`);
  }
  return out;
}

export function analyser(src: string): Noeud {
  const t = jetons(src);
  let p = 0;
  const vu = (x: string) => t[p] === x;
  const prendre = (x: string) => { if (t[p] !== x) throw new Error(`« ${x} » attendu`); p++; };
  const debutFacteur = () => p < t.length && /^(\d|[a-z(])/.test(t[p]);

  function somme(): Noeud {
    let a = terme();
    while (vu('+') || vu('-')) { const op = t[p++]; a = { t: 'op', op, a, b: terme() }; }
    return a;
  }
  function terme(): Noeud {
    let a = unaire();
    for (;;) {
      if (vu('*') || vu('/')) { const op = t[p++]; a = { t: 'op', op, a, b: unaire() }; }
      else if (debutFacteur()) a = { t: 'op', op: '*', a, b: puissance() }; // produit sous-entendu
      else return a;
    }
  }
  function unaire(): Noeud {
    if (vu('-')) { p++; return { t: 'neg', a: unaire() }; }
    if (vu('+')) { p++; return unaire(); }
    return puissance();
  }
  function puissance(): Noeud {
    const a = base();
    if (vu('^')) { p++; return { t: 'op', op: '^', a, b: exposant() }; }
    return a;
  }
  /** e^-x se lit e^(-x). Pour un exposant à plusieurs facteurs, il faut des parenthèses : e^(2x). */
  function exposant(): Noeud {
    if (vu('-')) { p++; return { t: 'neg', a: exposant() }; }
    return puissance();
  }
  function base(): Noeud {
    const x = t[p];
    if (x === undefined) throw new Error('expression incomplète');
    if (/^\d/.test(x)) { p++; return { t: 'n', v: Number(x) }; }
    if (x === '(') { p++; const a = somme(); prendre(')'); return a; }
    if (x === '|') { p++; const a = somme(); prendre('|'); return { t: 'f', nom: 'abs', a }; }
    if (FONCTIONS.includes(x)) {
      p++;
      if (vu('(')) { p++; const a = somme(); prendre(')'); return { t: 'f', nom: x, a }; }
      return { t: 'f', nom: x, a: puissance() };
    }
    if (/^[a-z]/.test(x)) { p++; return { t: 'v', nom: x }; }
    throw new Error(`« ${x} » inattendu`);
  }
  const r = somme();
  if (p < t.length) throw new Error(`« ${t[p]} » en trop`);
  return r;
}

const c = (re: number, im = 0): C => ({ re, im });
const mul = (a: C, b: C) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a: C, b: C) => { const d = b.re ** 2 + b.im ** 2; return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const expC = (z: C) => c(Math.exp(z.re) * Math.cos(z.im), Math.exp(z.re) * Math.sin(z.im));
const lnC = (z: C) => c(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re));
function puiss(a: C, b: C): C {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 4096) {
    let n = Math.abs(b.re), r = c(1), x = a;
    while (n) { if (n & 1) r = mul(r, x); x = mul(x, x); n >>= 1; }
    return b.re < 0 ? div(c(1), r) : r;
  }
  if (a.re === 0 && a.im === 0) return c(0);
  return expC(mul(b, lnC(a)));
}

export function evalC(n: Noeud, vars: Record<string, C>): C {
  switch (n.t) {
    case 'n': return c(n.v);
    case 'v': {
      if (vars[n.nom]) return vars[n.nom];
      if (n.nom === 'e') return c(Math.E);
      if (n.nom === 'pi') return c(Math.PI);
      if (n.nom === 'i' || n.nom === 'j') return c(0, 1);
      throw new Error(`lettre inconnue : ${n.nom}`);
    }
    case 'neg': { const a = evalC(n.a, vars); return c(-a.re, -a.im); }
    case 'f': {
      const a = evalC(n.a, vars);
      switch (n.nom) {
        case 'sqrt': return a.im === 0 && a.re >= 0 ? c(Math.sqrt(a.re)) : expC(mul(c(0.5), lnC(a)));
        case 'exp': return expC(a);
        case 'ln': return a.im === 0 && a.re > 0 ? c(Math.log(a.re)) : lnC(a);
        case 'cos': return a.im === 0 ? c(Math.cos(a.re)) : c(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
        case 'sin': return a.im === 0 ? c(Math.sin(a.re)) : c(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
        case 'tan': return c(Math.tan(a.re));
        case 'abs': return c(Math.hypot(a.re, a.im));
        case 'arg': return c(Math.atan2(a.im, a.re));
        default: return c(a.re, -a.im); // conj
      }
    }
    default: {
      // e^(…) : exponentielle exacte
      if (n.op === '^' && n.a.t === 'v' && n.a.nom === 'e' && !vars.e) return expC(evalC(n.b, vars));
      const a = evalC(n.a, vars), b = evalC(n.b, vars);
      if (n.op === '+') return c(a.re + b.re, a.im + b.im);
      if (n.op === '-') return c(a.re - b.re, a.im - b.im);
      if (n.op === '*') return mul(a, b);
      if (n.op === '/') return div(a, b);
      return puiss(a, b);
    }
  }
}

/** Fonction réelle d'une variable : NaN là où elle n'est pas définie. */
export function fonction(src: string, variable = 'x'): (x: number, params?: Record<string, number>) => number {
  const n = analyser(src);
  return (x, params = {}) => {
    const vars: Record<string, C> = { [variable]: c(x) };
    for (const k in params) vars[k] = c(params[k]);
    const r = evalC(n, vars);
    return Math.abs(r.im) > 1e-9 * (1 + Math.abs(r.re)) ? NaN : r.re;
  };
}

/** Deux écritures donnent-elles la même chose ? Testé sur plusieurs valeurs de la variable. */
export function equivalent(saisie: string, attendu: string): boolean {
  let a: Noeud, b: Noeud;
  // « f'(x) = … », « z = … » : on garde ce qui suit le dernier signe =
  const droite = (s: string) => s.split('=').pop()!;
  try { a = analyser(droite(saisie)); b = analyser(droite(attendu)); } catch { return false; }
  let comparees = 0;
  for (const x of [0.37, 0.83, 1.41, 2.3, 3.7, 5.2, -0.6, -1.9]) {
    const vars: Record<string, C> = {};
    for (const k of 'xtnkabzy') vars[k] = c(k === 'x' || k === 't' ? x : x + k.charCodeAt(0) / 100);
    let va: C, vb: C;
    try { vb = evalC(b, vars); va = evalC(a, vars); } catch { return false; }
    if (!Number.isFinite(vb.re) || !Number.isFinite(vb.im)) continue;
    if (!Number.isFinite(va.re) || !Number.isFinite(va.im)) return false;
    if (Math.hypot(va.re - vb.re, va.im - vb.im) > 1e-6 * (1 + Math.hypot(vb.re, vb.im))) return false;
    comparees++;
  }
  return comparees > 1;
}

/** Calcul complexe laissé tel quel (produit, quotient ou puissance non effectués) : ce n'est pas une forme finale. */
export function nonCalcule(saisie: string, attendu: string): boolean {
  const i = /(^|[^a-z])[ij]($|[^a-z])/i;
  if (!i.test(nettoyer(attendu).replace(/pi/gi, ''))) return false; // seulement si la réponse attendue est complexe
  const s = nettoyer(saisie).replace(/\s+/g, '').replace(/pi/gi, '');
  return /(^|[^\^])\([^()]*[ij][^()]*\)\*?\(/.test(s) || /\/\([^()]*[ij]/.test(s) || /(^|[^\^])\([^()]*[ij][^()]*\)\^\d/.test(s);
}
