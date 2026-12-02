import katex from 'katex';

const html = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Formule LaTeX → HTML. Une formule fausse arrête la compilation du site (throwOnError). */
export function tex(source: string, bloc = false): string {
  return katex.renderToString(source, { displayMode: bloc, throwOnError: true, strict: false, output: 'htmlAndMathml', trust: false });
}

/** Texte simple avec des formules entre $…$ (ou $$…$$) → HTML. */
export function riche(texte: string): string {
  return texte
    .split(/(\$\$[^$]+\$\$|\$[^$]+\$)/)
    .map((m) => (m.startsWith('$$') ? tex(m.slice(2, -2), true) : m.startsWith('$') && m.endsWith('$') && m.length > 2 ? tex(m.slice(1, -1)) : html(m)))
    .join('');
}

export const echapper = html;
