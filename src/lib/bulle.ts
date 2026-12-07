/**
 * Bulle de verre qui glisse sous l'onglet actif d'un menu (en-tête et barre d'onglets du téléphone).
 * - Sur un conteneur [data-bulle] : ajoute <span class="bulle">, posée sous le lien aria-current.
 * - Au survol ou au focus clavier, la bulle suit le lien visé, puis revient sur l'onglet actif.
 * - D'une page à l'autre, elle repart de sa position précédente et glisse vers le nouvel onglet.
 * - Effet « jelly » léger (étirement puis petit rebond, écrasement à l’appui), coupé si « Réduire les animations ».
 * Sans JavaScript, le style de secours (fond sous aria-current) reste en place.
 */
type Pos = { x: number; y: number; w: number; h: number };
const dernieres = new Map<string, Pos>();

function mesure(lien: HTMLElement): Pos {
  return { x: lien.offsetLeft, y: lien.offsetTop, w: lien.offsetWidth, h: lien.offsetHeight };
}

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Effet « jelly » léger : la bulle s'étire dans le sens du mouvement, puis rebondit un peu avant de se poser. */
function gelee(bulle: HTMLElement, dx: number) {
  if (calme() || !bulle.animate || Math.abs(dx) < 4) return;
  const f = Math.min(1, Math.abs(dx) / 220); // plus le saut est long, plus elle s'étire (sans excès)
  const sx = 1 + 0.14 * f, sy = 1 - 0.1 * f;
  bulle.getAnimations().forEach((a) => { if ((a as Animation).id === 'gelee') a.cancel(); });
  const a = bulle.animate(
    [
      { scale: '1 1' },
      { scale: `${sx} ${sy}`, offset: 0.3 },
      { scale: `${1 - (sx - 1) * 0.35} ${1 + (1 - sy) * 0.35}`, offset: 0.62 },
      { scale: '1.012 0.992', offset: 0.82 },
      { scale: '1 1' },
    ],
    { duration: 560, easing: 'ease-out' },
  );
  a.id = 'gelee';
}

/** Appui : la bulle s'écrase un peu sous le doigt, puis reprend sa forme. */
function appui(bulle: HTMLElement) {
  if (calme() || !bulle.animate) return;
  bulle.animate([{ scale: '1 1' }, { scale: '0.94 0.9', offset: 0.35 }, { scale: '1.03 1.02', offset: 0.7 }, { scale: '1 1' }], { duration: 380, easing: 'ease-out' });
}

function poser(bulle: HTMLElement, p: Pos | null, jelly = true) {
  if (!p) { bulle.style.opacity = '0'; return; }
  const avant = parseFloat(bulle.style.getPropertyValue('--x'));
  if (jelly && bulle.style.opacity === '1' && !Number.isNaN(avant) && !bulle.classList.contains('sans-anim')) gelee(bulle, p.x - avant);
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
    const surActif = () => {
      const a = actif();
      const p = a ? mesure(a) : null;
      poser(bulle, p);
      if (p) dernieres.set(cle, p);
    };

    // Départ : position de la page précédente (sans animation), puis glissement vers l'onglet actif
    const avant = dernieres.get(cle);
    bulle.classList.add('sans-anim');
    poser(bulle, avant ?? (actif() ? mesure(actif()!) : null));
    void bulle.offsetWidth;
    bulle.classList.remove('sans-anim');
    requestAnimationFrame(surActif);

    liens.forEach((a) => {
      a.addEventListener('pointerenter', () => poser(bulle, mesure(a)));
      a.addEventListener('focus', () => poser(bulle, mesure(a)));
      a.addEventListener('pointerdown', () => { poser(bulle, mesure(a)); appui(bulle); });
    });
    menu.addEventListener('pointerleave', surActif);
    menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget as Node)) surActif(); });

    const ro = new ResizeObserver(() => { bulle.classList.add('sans-anim'); surActif(); requestAnimationFrame(() => bulle.classList.remove('sans-anim')); });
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
