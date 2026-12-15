/**
 * Pages « rubrique » (Cours, TP, Contrôles) : recherche + filtres par matière, anneaux de score.
 * - Filtrer : les lignes qui partent se replient en fondu flou, celles qui arrivent se déplient
 *   (hauteur par `basculer()`, flou par une animation à part) ; une matière vide se replie entière.
 * - Compteurs des filtres mis à jour pendant la frappe ; « / » met le curseur dans la recherche.
 * - Ancre `#cle` (matière ou prof, anciens liens) : filtre la matière au chargement.
 * - Anneaux `[data-anneau="<id du cours>"]` : dernier score au test blanc (sinon au quiz), sur cet appareil.
 */
import { basculer, visible } from './repli';
import { historique } from './scores';

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function flou(el: HTMLElement, entree: boolean) {
  if (calme() || !el.animate) return;
  const k = [{ filter: 'blur(6px)' }, { filter: 'blur(0px)' }];
  el.animate(entree ? k : k.reverse(), { duration: 280, easing: 'cubic-bezier(.3,.7,.2,1)' });
}

function montrer(el: HTMLElement, oui: boolean, anime: boolean) {
  if (visible(el) === oui) return;
  if (anime) flou(el, oui);
  basculer(el, oui, anime);
}

export function initFiltres() {
  const zone = document.querySelector<HTMLElement>('[data-rub-filtres]');
  if (!zone || zone.dataset.pret) return;
  zone.dataset.pret = '1';
  const input = zone.querySelector<HTMLInputElement>('[data-q]');
  const chips = [...zone.querySelectorAll<HTMLButtonElement>('[data-g]')];
  const lignes = [...document.querySelectorAll<HTMLElement>('.rub-ligne[data-g]')];
  const groupes = [...document.querySelectorAll<HTMLElement>('[data-groupe]')];
  const aucun = document.querySelector<HTMLElement>('[data-aucun]');
  let g = '';

  function filtrer(anime = true) {
    const q = (input?.value ?? '').trim().toLowerCase();
    const trouve = (l: HTMLElement) => !q || (l.dataset.texte ?? '').includes(q);
    // Compteurs : ce que donnerait chaque filtre avec la recherche actuelle
    chips.forEach((c) => {
      const n = lignes.filter((l) => !l.classList.contains('absent') && (!c.dataset.g || l.dataset.g === c.dataset.g) && trouve(l)).length;
      const el = c.querySelector('.rub-chip-n');
      if (el) el.textContent = String(n);
    });
    const ok = new Set(lignes.filter((l) => (!g || l.dataset.g === g) && trouve(l)));
    // Une matière qui disparaît ou apparaît entière : elle seule est animée, ses lignes changent d'un coup
    groupes.forEach((gr) => {
      const garde = [...gr.querySelectorAll<HTMLElement>('.rub-ligne[data-g]')].some((l) => ok.has(l));
      const bascule = visible(gr) !== garde;
      gr.querySelectorAll<HTMLElement>('.rub-ligne[data-g]').forEach((l) => montrer(l, ok.has(l), anime && !bascule && garde));
      gr.querySelectorAll<HTMLElement>('.rub-bloc').forEach((b) => {
        const v = [...b.querySelectorAll<HTMLElement>('.rub-ligne[data-g]')].some((l) => ok.has(l));
        montrer(b, v, anime && !bascule && garde);
      });
      montrer(gr, garde, anime);
    });
    if (aucun) aucun.hidden = ok.size > 0;
  }

  function choisir(cle: string, anime = true) {
    g = cle;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.g === cle)));
    filtrer(anime);
  }
  input?.addEventListener('input', () => filtrer(true));
  chips.forEach((b) => b.addEventListener('click', () => choisir(b.dataset.g!)));

  // Lien direct : /tp/#web (matière) ou ancien lien par prof /tp/#leroy
  const ancre = (() => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } })();
  if (ancre) {
    const cle = chips.some((c) => c.dataset.g === ancre)
      ? ancre
      : groupes.find((x) => (x.dataset.profs ?? '').split(' ').includes(ancre))?.dataset.groupe;
    if (cle) {
      choisir(cle, false);
      (document.getElementById(ancre) ?? document.getElementById(cle))?.scrollIntoView();
      return;
    }
  }
  filtrer(false);
}

/** Anneaux de score : dernier test blanc (sinon dernier quiz) de chaque chapitre. */
export function anneaux() {
  document.querySelectorAll<HTMLElement>('[data-anneau]').forEach((a) => {
    const hist = historique(a.dataset.anneau!);
    const dernier = [...hist].reverse().find((h) => h.mode === 'test') ?? [...hist].reverse().find((h) => h.mode === 'quiz');
    if (!dernier || !dernier.total) return;
    const p = Math.round((dernier.score / dernier.total) * 100);
    a.hidden = false;
    a.title = `Dernier ${dernier.mode === 'test' ? 'test blanc' : 'quiz'} : ${p} % (sur cet appareil)`;
    a.querySelector('b')!.textContent = String(p);
    const val = a.querySelector<SVGCircleElement>('.val')!;
    requestAnimationFrame(() => requestAnimationFrame(() => (val.style.strokeDasharray = `${p} 100`)));
  });
}

let raccourci = false;
export function initRubrique() {
  initFiltres();
  anneaux();
  if (raccourci) return;
  raccourci = true;
  document.addEventListener('keydown', (e) => {
    const input = document.querySelector<HTMLInputElement>('[data-rub-filtres] [data-q]');
    if (e.key === '/' && input && document.activeElement !== input && !(e.target as HTMLElement).closest('input, textarea, [contenteditable]')) {
      e.preventDefault();
      input.focus();
    }
  });
}
