/**
 * Animations communes du site.
 *
 * `transition(maj, type)` applique un changement d'interface (changer d'écran,
 * de question, de vue…) avec l'API View Transitions du navigateur : l'ancien
 * état s'efface pendant que le nouveau apparaît, sans à-coup. Si le navigateur
 * ne la gère pas, ou si l'utilisateur a demandé moins d'animations, le
 * changement est simplement appliqué.
 *
 * `type` est posé sur <html data-vt="…"> pendant la transition : le CSS peut
 * ainsi animer différemment selon l'action (ex. « suivant » = glisse à gauche).
 *
 * `zone` : l'élément qui change (ex. le contenu du cours). Il est animé à part
 * (view-transition-name « zone ») pendant la transition seulement, pour que
 * l'en-tête et le reste de la page ne bougent pas.
 */
export function transition(maj: () => void, type?: string, zone?: HTMLElement | null): Promise<void> {
  type VT = { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void> };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Onglet en arrière-plan : le navigateur ne dessine pas, on applique tout de suite
  if (reduit || !doc.startViewTransition || document.visibilityState !== 'visible') {
    maj();
    return Promise.resolve();
  }
  const html = document.documentElement;
  if (type) html.dataset.vt = type;
  if (zone) zone.style.viewTransitionName = 'zone';
  const vt = doc.startViewTransition(maj);
  // Une transition interrompue par une autre n'est pas une erreur
  vt.ready.catch(() => {});
  vt.updateCallbackDone.catch(() => {});
  return vt.finished
    .catch(() => {})
    .finally(() => {
      if (zone) zone.style.viewTransitionName = '';
      if (html.dataset.vt === type) delete html.dataset.vt;
    });
}
