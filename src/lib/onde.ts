/**
 * Animation d'ouverture de la Bibliothèque : anneaux de lumière qui partent du centre.
 * Shader repris du composant « Shader Animation » de 21st.dev, réécrit en WebGL simple (sans Three.js).
 * L'onde n'est jouée qu'une seule fois : quand les anneaux sont sortis de l'écran, le rendu s'arrête.
 * « Réduire les animations » : une seule image fixe, anneaux au milieu de l'écran.
 */
const VS = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `
precision highp float;
uniform vec2 resolution;
uniform float t;
void main(void) {
  vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
  float lineWidth = 0.002;
  vec3 color = vec3(0.0);
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 5; i++) {
      color[j] += lineWidth * float(i * i) / abs(fract(t - 0.01 * float(j) + float(i) * 0.01) * 5.0 - length(uv) + mod(uv.x + uv.y, 0.2));
    }
  }
  gl_FragColor = vec4(color, 1.0);
}`;

/** Vitesse d'origine : time += 0.05 par image et t = time × 0.05, soit 0,15 par seconde à 60 images/s. */
const VITESSE = 0.15;

function shader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

/** Lance l'onde dans le canvas. Renvoie une fonction d'arrêt (à appeler avant de quitter la page). */
export function lancerOnde(canvas: HTMLCanvasElement, fini?: () => void): () => void {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) { fini?.(); return () => {}; }
  const vs = shader(gl, gl.VERTEX_SHADER, VS);
  const fs = shader(gl, gl.FRAGMENT_SHADER, FS);
  const prog = gl.createProgram()!;
  if (!vs || !fs) { fini?.(); return () => {}; }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fini?.(); return () => {}; }
  gl.useProgram(prog);

  // Un rectangle qui couvre tout le canvas
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'resolution');
  const uT = gl.getUniformLocation(prog, 't');

  let fin = 0.5;
  const taille = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    // L'onde est finie quand le plus petit anneau a dépassé le coin de l'écran
    const r = Math.max(w, h) / Math.min(w, h);
    fin = Math.min(0.95, 0.02 + (Math.sqrt(1 + r * r) + 0.25) / 5);
  };
  const dessiner = (t: number) => { gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  taille();
  let id = 0;
  let tCourant = 0;
  let termine = false;
  const terminer = () => { if (termine) return; termine = true; fini?.(); };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tCourant = 0.16;
    dessiner(tCourant);
    terminer();
  } else {
    const depart = performance.now();
    const image = (now: number) => {
      tCourant = ((now - depart) / 1000) * VITESSE;
      if (tCourant >= fin) { dessiner(fin); terminer(); return; }
      dessiner(tCourant);
      id = requestAnimationFrame(image);
    };
    id = requestAnimationFrame(image);
  }

  // Redimensionnement : on redessine l'image en cours (même après la fin de l'onde)
  const ro = new ResizeObserver(() => { taille(); dessiner(Math.min(tCourant, fin)); });
  ro.observe(canvas);

  return () => {
    cancelAnimationFrame(id);
    ro.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
