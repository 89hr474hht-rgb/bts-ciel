/**
 * Bulle de verre qui glisse sous l'onglet actif d'un menu (en-tête et barre d'onglets du téléphone).
 * - Sur un conteneur [data-bulle] : ajoute <span class="bulle">, posée sous le lien aria-current.
 * - Au survol ou au focus clavier, la bulle suit le lien visé, puis revient sur l'onglet actif.
 * - D'une page à l'autre, elle repart de sa position précédente et glisse vers le nouvel onglet.
 * - Effet « jelly » discret (étirement puis petit rebond, écrasement à l’appui), coupé si « Réduire les animations ».
 * Sans JavaScript, le style de secours (fond sous aria-current) reste en place.
 */
type Pos = { x: number; y: number; w: number; h: number };
const dernieres = new Map<string, Pos>();

function mesure(lien: HTMLElement): Pos {
  return { x: lien.offsetLeft, y: lien.offsetTop, w: lien.offsetWidth, h: lien.offsetHeight };
}

/** Force de l'effet au survol (au clic et en changeant de page : 1). */
const SURVOL = 0.5;

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Échelle actuelle de la bulle (pour enchaîner deux effets sans à-coup). */
const echelle = (bulle: HTMLElement) => {
  const v = getComputedStyle(bulle).scale;
  return v && v !== 'none' ? v : '1 1';
};
/** Arrête l'effet en cours ; le suivant repart de la forme actuelle. */
function stopper(bulle: HTMLElement) {
  const depart = echelle(bulle);
  bulle.getAnimations().forEach((a) => { if ((a as Animation).id === 'gelee') a.cancel(); });
  return depart;
}

/**
 * Effet « jelly » : la bulle s'étire dans le sens du mouvement, puis rebondit un peu avant de se poser.
 * force : 1 pour un changement de page ou un clic, plus faible au survol (sinon ça bouge sans arrêt).
 */
function gelee(bulle: HTMLElement, dx: number, force = 1) {
  if (calme() || !bulle.animate || Math.abs(dx) < 4) return;
  const f = Math.min(1, Math.abs(dx) / 220) * force;
  const sx = 1 + 0.15 * f, sy = 1 - 0.11 * f;
  const depart = stopper(bulle);
  const a = bulle.animate(
    [
      { scale: depart },
      { scale: `${sx} ${sy}`, offset: 0.32 },
      { scale: `${1 - (sx - 1) * 0.35} ${1 + (1 - sy) * 0.35}`, offset: 0.62 },
      { scale: '1 1' },
    ],
    { duration: 560, easing: 'ease-out' },
  );
  a.id = 'gelee';
}

/** Appui : la bulle s'écrase un peu sous le doigt, puis reprend sa forme. */
function appui(bulle: HTMLElement) {
  if (calme() || !bulle.animate) return;
  const depart = stopper(bulle);
  const a = bulle.animate([{ scale: depart }, { scale: '0.94 0.9', offset: 0.35 }, { scale: '1.02 1.02', offset: 0.7 }, { scale: '1 1' }], { duration: 380, easing: 'ease-out' });
  a.id = 'gelee';
}

function poser(bulle: HTMLElement, p: Pos | null, force = 1) {
  if (!p) { bulle.style.opacity = '0'; return; }
  const avant = parseFloat(bulle.style.getPropertyValue('--x'));
  if (force > 0 && bulle.style.opacity === '1' && !Number.isNaN(avant) && !bulle.classList.contains('sans-anim')) gelee(bulle, p.x - avant, force);
  bulle.style.opacity = '1';
  bulle.style.setProperty('--x', `${p.x}px`);
  bulle.style.setProperty('--y', `${p.y}px`);
  bulle.style.setProperty('--w', `${p.w}px`);
  bulle.style.setProperty('--h', `${p.h}px`);
}

export function initBulles() {
  document.querySelectorAll<HTMLElement>('[data-bulle]').forEach((menu) => {
    if (menu.querySelector(':scope > .bulle')) return;
    const cle = menu.dataset.bulle || 'menu';
    const bulle = document.createElement('span');
    bulle.className = 'bulle';
    bulle.setAttribute('aria-hidden', 'true');
    menu.prepend(bulle);
    menu.classList.add('a-bulle');

    const liens = [...menu.querySelectorAll<HTMLElement>('a')];
    const actif = () => liens.find((a) => a.getAttribute('aria-current') === 'page') ?? null;
    const surActif = (force = 1) => {
      const a = actif();
      const p = a ? mesure(a) : null;
      poser(bulle, p, force);
      if (p) dernieres.set(cle, p);
    };

    // Départ : position de la page précédente (sans animation), puis glissement vers l'onglet actif
    const avant = dernieres.get(cle);
    bulle.classList.add('sans-anim');
    poser(bulle, avant ?? (actif() ? mesure(actif()!) : null));
    void bulle.offsetWidth;
    bulle.classList.remove('sans-anim');
    requestAnimationFrame(() => surActif());

    liens.forEach((a) => {
      a.addEventListener('pointerenter', () => poser(bulle, mesure(a), SURVOL));
      a.addEventListener('focus', () => poser(bulle, mesure(a), SURVOL));
      a.addEventListener('pointerdown', () => { poser(bulle, mesure(a)); appui(bulle); });
    });
    menu.addEventListener('pointerleave', () => surActif(SURVOL));
    menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget as Node)) surActif(SURVOL); });

    // Redimensionnement : on replace la bulle sans animation. Le premier appel (à l'observation) est ignoré,
    // sinon il couperait le glissement d'arrivée depuis la page précédente.
    let premier = true;
    const ro = new ResizeObserver(() => {
      if (premier) { premier = false; return; }
      bulle.classList.add('sans-anim'); surActif(0); requestAnimationFrame(() => bulle.classList.remove('sans-anim'));
    });
    ro.observe(menu);
    document.addEventListener('astro:before-swap', () => ro.disconnect(), { once: true });
  });
}

/** En-tête : un peu plus compact et plus opaque dès qu'on a défilé. */
export function initDefilement() {
  const barre = document.querySelector<HTMLElement>('.topbar');
  if (!barre) return;
  const maj = () => barre.classList.toggle('defile', window.scrollY > 8);
  maj();
  window.addEventListener('scroll', maj, { passive: true });
  document.addEventListener('astro:before-swap', () => window.removeEventListener('scroll', maj), { once: true });
}
