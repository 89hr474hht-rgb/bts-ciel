/**
 * Bulle de verre qui glisse sous l'onglet actif d'un menu (en-tête et barre d'onglets du téléphone).
 * - Sur un conteneur [data-bulle] : ajoute <span class="bulle">, posée sous le lien aria-current.
 * - Au survol ou au focus clavier, la bulle suit le lien visé, puis revient sur l'onglet actif.
 * - D'une page à l'autre, elle repart de sa position précédente et glisse vers le nouvel onglet.
 * Sans JavaScript, le style de secours (fond sous aria-current) reste en place.
 */
type Pos = { x: number; y: number; w: number; h: number };
const dernieres = new Map<string, Pos>();

function mesure(lien: HTMLElement): Pos {
  return { x: lien.offsetLeft, y: lien.offsetTop, w: lien.offsetWidth, h: lien.offsetHeight };
}

function poser(bulle: HTMLElement, p: Pos | null) {
  if (!p) { bulle.style.opacity = '0'; return; }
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
