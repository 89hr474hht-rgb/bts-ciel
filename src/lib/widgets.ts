/**
 * Lance un composant interactif sur chaque élément qui correspond, une seule fois par élément :
 * au chargement de la page, et quand un contenu est ajouté plus tard (exercices chargés à la demande,
 * événement « bts:contenu »).
 */
export function surPage(selecteur: string, init: (el: HTMLElement) => void) {
  const lancer = () =>
    document.querySelectorAll<HTMLElement>(selecteur).forEach((el) => {
      if (el.dataset.widgetPret) return;
      el.dataset.widgetPret = '1';
      init(el);
    });
  document.addEventListener('astro:page-load', lancer);
  document.addEventListener('bts:contenu', lancer);
  // Script évalué après l'insertion d'un contenu différé (ordre des modules non garanti) : on rattrape
  if (document.readyState !== 'loading') queueMicrotask(lancer);
}
