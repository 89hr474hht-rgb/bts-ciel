/**
 * Montrer / cacher un bloc en douceur (filtres de la Bibliothèque) : le bloc se replie (hauteur, marges et
 * bordures jusqu'à 0, fondu) puis passe en `hidden`, ou se déplie depuis 0 jusqu'à sa taille naturelle.
 * Ce qui suit glisse donc à sa nouvelle place au lieu de sauter.
 * - Un nouveau filtre pendant l'animation repart de la forme actuelle (pas d'à-coup).
 * - « Réduire les animations » ou anime = false : changement immédiat.
 */
const DUREE = 280;
const COURBE = 'cubic-bezier(.3, .7, .2, 1)';
const PROPS = ['height', 'paddingTop', 'paddingBottom', 'marginTop', 'marginBottom', 'borderTopWidth', 'borderBottomWidth', 'opacity'] as const;

const enCours = new WeakMap<HTMLElement, Animation>();
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Visible ou en train d'apparaître (un bloc qui se replie compte comme caché). */
export const visible = (el: HTMLElement) => !el.hidden && el.dataset.repli !== 'sortie';

function forme(el: HTMLElement): Keyframe {
  const s = getComputedStyle(el);
  const k: Keyframe = { height: `${el.getBoundingClientRect().height}px` };
  for (const p of PROPS) if (p !== 'height') k[p] = s[p];
  return k;
}
const VIDE: Keyframe = { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px', opacity: 0 };

function nettoyer(el: HTMLElement) {
  el.style.removeProperty('overflow');
  el.style.removeProperty('box-sizing');
  delete el.dataset.repli;
}

export function basculer(el: HTMLElement, montrer: boolean, anime = true) {
  const avant = enCours.get(el);
  if (!anime || calme() || !el.animate) {
    avant?.cancel();
    enCours.delete(el);
    nettoyer(el);
    el.hidden = !montrer;
    return;
  }
  if (visible(el) === montrer) return;

  // Départ : la forme actuelle si une animation tourne déjà, sinon plein (sortie) ou vide (entrée)
  let depart: Keyframe | null = null;
  if (avant) { depart = forme(el); avant.cancel(); }
  el.style.boxSizing = 'border-box';
  el.style.overflow = 'clip';

  let images: Keyframe[];
  if (montrer) {
    el.hidden = false;
    el.dataset.repli = 'entree';
    const plein = forme(el);
    images = [depart ?? VIDE, plein];
  } else {
    el.dataset.repli = 'sortie';
    images = [depart ?? forme(el), VIDE];
  }
  const a = el.animate(images, { duration: DUREE, easing: COURBE, fill: 'forwards' });
  enCours.set(el, a);
  a.onfinish = () => {
    if (enCours.get(el) !== a) return;
    enCours.delete(el);
    if (!montrer) el.hidden = true;
    nettoyer(el);
    a.cancel();
  };
}
