/**
 * Fond de l'accueil : de fines particules suivent un champ de bruit (Perlin) et laissent une courte traînée.
 * D'après « Fluid Particles Background » (21st.dev, React + Tailwind), réécrit en TypeScript simple.
 * Allégé pour ne pas être gourmand :
 * - nombre de particules selon la surface de l'écran (au plus 1 500), un pixel CSS par pixel de dessin ;
 * - un seul tracé par niveau d'opacité (6 remplissages par image au lieu d'un par particule) ;
 * - 60 images/s au plus (écrans 120 Hz compris), vitesse indépendante de la fréquence ;
 * - arrêt quand l'onglet est caché ou que le canevas sort de l'écran ; « Réduire les animations » : une image fixe.
 * Le canevas est repeint chaque image avec la couleur de fond de son bloc (à 9 %) : c'est ce qui crée la traînée.
 */
const PERM = [
  151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
  247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
  74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
  65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64,
  52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
  119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104,
  218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157,
  184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
];
const P = new Uint8Array(512);
for (let i = 0; i < 512; i++) P[i] = PERM[i & 255];

const fondu = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (t: number, a: number, b: number) => a + t * (b - a);
function grad(h: number, x: number, y: number, z: number) {
  h &= 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}
/** Bruit de Perlin en 3 dimensions (x, y, temps), entre -1 et 1. */
function bruit(x: number, y: number, z: number) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fondu(x), v = fondu(y), w = fondu(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return mix(w,
    mix(v, mix(u, grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z)), mix(u, grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z))),
    mix(v, mix(u, grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1)), mix(u, grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1))));
}

const ECHELLE = 0.003; // finesse du champ de bruit
const OPACITE = { sombre: 0.15, clair: 0.11 }; // opacité maximale d'une particule (un peu moins sur fond clair)
const NIVEAUX = 6; // niveaux d'opacité (un tracé par niveau)
const TRAINE = 0.09; // part de fond repeinte à chaque image (60 i/s)
const VITESSE = 0.8; // pixels par image à 60 i/s (2,5 fois plus lent que l'original)
const DERIVE = 0.00004; // vitesse à laquelle le champ de bruit change de forme
const PAS = 1000 / 60;

type Part = { x: number; y: number; r: number; vie: number; max: number };

export function lancerParticules(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => {};
  const racine = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, fond = '#fff', encre = '0,0,0', opacite = OPACITE.clair;
  const parts: Part[] = [];
  const niveaux: Part[][] = Array.from({ length: NIVEAUX }, () => []);

  const nouvelle = (p?: Part): Part => {
    const q = p ?? ({} as Part);
    q.x = Math.random() * w; q.y = Math.random() * h;
    if (!p) { q.r = 0.5 + Math.random() * 1.5; q.max = 220 + Math.random() * 110; q.vie = Math.random() * q.max; }
    return q;
  };

  const couleurs = () => {
    // Couleur du bloc qui contient le canevas (sinon celle de la page)
    const c = canvas.parentElement ? getComputedStyle(canvas.parentElement).backgroundColor : '';
    fond = c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c) ? c : getComputedStyle(racine).backgroundColor || '#fff';
    const nuit = racine.classList.contains('dark');
    encre = nuit ? '255,255,255' : '0,0,0';
    opacite = nuit ? OPACITE.sombre : OPACITE.clair;
  };
  const peindreFond = (a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = fond; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; };

  const dimensionner = () => {
    const nw = canvas.clientWidth, nh = canvas.clientHeight;
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = canvas.width = nw; h = canvas.height = nh;
    const n = Math.round(Math.min(1500, Math.max(250, (w * h) / 850)));
    while (parts.length < n) parts.push(nouvelle());
    parts.length = n;
    for (const p of parts) if (p.x > w || p.y > h) nouvelle(p);
    peindreFond();
  };

  let t = 0;
  const etape = (k: number) => {
    // k = durée de l'image en « images à 60 i/s » (1 à 60 i/s, 0,5 à 120 i/s…)
    peindreFond(1 - Math.pow(1 - TRAINE, k));
    t += k * PAS * DERIVE;
    for (const n of niveaux) n.length = 0;
    const v = VITESSE * k;
    for (const p of parts) {
      p.vie += k;
      if (p.vie > p.max) { p.vie = 0; nouvelle(p); }
      const a = bruit(p.x * ECHELLE, p.y * ECHELLE, t) * Math.PI * 4;
      p.x += Math.cos(a) * v; p.y += Math.sin(a) * v;
      if (p.x < 0) p.x = w; else if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; else if (p.y > h) p.y = 0;
      const o = Math.sin((p.vie / p.max) * Math.PI); // apparition puis disparition en douceur
      const i = Math.min(NIVEAUX - 1, Math.floor(o * NIVEAUX));
      if (o > 0.04) niveaux[i].push(p);
    }
    niveaux.forEach((liste, i) => {
      if (!liste.length) return;
      ctx.fillStyle = `rgba(${encre},${(((i + 0.5) / NIVEAUX) * opacite).toFixed(3)})`;
      ctx.beginPath();
      for (const p of liste) { ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); }
      ctx.fill();
    });
  };

  couleurs();
  dimensionner();

  let rAF = 0, avant = 0, arrete = false;
  const boucle = (now: number) => {
    rAF = requestAnimationFrame(boucle);
    const dt = now - avant;
    if (dt < PAS - 2) return; // écrans 120 Hz : une image sur deux
    avant = now;
    etape(Math.min(dt, 50) / PAS);
  };
  let vu = true;
  const demarrer = () => { if (arrete || calme || rAF || document.hidden || !vu) return; avant = performance.now(); rAF = requestAnimationFrame(boucle); };
  const pause = () => { cancelAnimationFrame(rAF); rAF = 0; };

  if (calme) for (let i = 0; i < 40; i++) etape(1); // image fixe : quelques pas, puis rien ne bouge
  demarrer();

  // Thème changé : nouvelles couleurs, fond repeint d'un coup
  // (les autres classes posées sur <html> ne comptent pas)
  let sombre = racine.classList.contains('dark');
  const mo = new MutationObserver(() => {
    if (racine.classList.contains('dark') === sombre) return;
    sombre = !sombre;
    couleurs(); peindreFond();
    if (calme) for (let i = 0; i < 40; i++) etape(1);
  });
  mo.observe(racine, { attributes: true, attributeFilter: ['class'] });
  // Redimensionnement : seulement quand la fenêtre est stable (le canevas est vidé à chaque changement de taille)
  let attente = 0;
  const ro = new ResizeObserver(() => { clearTimeout(attente); attente = window.setTimeout(() => { dimensionner(); if (calme) for (let i = 0; i < 40; i++) etape(1); }, 120); });
  ro.observe(canvas);
  // Canevas hors de l'écran (on a descendu la page) : plus aucun calcul
  const io = new IntersectionObserver(([e]) => { vu = e.isIntersecting; vu ? demarrer() : pause(); });
  io.observe(canvas);
  const visibilite = () => (document.hidden ? pause() : demarrer());
  document.addEventListener('visibilitychange', visibilite);

  return () => {
    arrete = true;
    pause();
    clearTimeout(attente);
    mo.disconnect();
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', visibilite);
  };
}
