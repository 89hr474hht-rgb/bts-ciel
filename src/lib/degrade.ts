/**
 * Fond animé du haut de « Mon espace » : un dégradé de couleurs qui ondule lentement (shader WebGL 2).
 * D'après « Animated Gradient » (21st.dev, React + Tailwind), réécrit en TypeScript simple, préréglage « Prism ».
 * Différences avec l'original :
 * - couleur de fond transparente : la page se voit dessous, et les couleurs suivent le thème clair / sombre ;
 * - rendu à demi-résolution (motif flou, différence invisible), 60 images/s au plus ;
 * - arrêt quand l'onglet est caché ou que le canevas sort de l'écran ; « Réduire les animations » : une image fixe ;
 * - contexte WebGL libéré en quittant la page.
 */
const VS = `#version 300 es
in vec4 a_position;
void main() { gl_Position = a_position; }`;

// Shader d'origine (aucune modification du calcul)
const FS = `#version 300 es
precision highp float;
uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;
uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1;
uniform vec4 u_color2;
uniform vec4 u_color3;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;
out vec4 fragColor;
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123); }
float noise(vec2 st) {
  vec2 i = floor(st); vec2 f = fract(st);
  float a = random(i); float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0)); float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec4 blend_colors(vec4 c1, vec4 c2, vec4 c3, float mixer, float edgesWidth, float edge_blur) {
  vec3 color1 = c1.rgb * c1.a; vec3 color2 = c2.rgb * c2.a; vec3 color3 = c3.rgb * c3.a;
  float r1 = smoothstep(.0 + .35 * edgesWidth, .7 - .35 * edgesWidth + .5 * edge_blur, mixer);
  float r2 = smoothstep(.3 + .35 * edgesWidth, 1. - .35 * edgesWidth + edge_blur, mixer);
  vec3 blended_color_2 = mix(color1, color2, r1);
  float blended_opacity_2 = mix(c1.a, c2.a, r1);
  vec3 c = mix(blended_color_2, color3, r2);
  float o = mix(blended_opacity_2, c3.a, r2);
  return vec4(c, o);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float t = .5 * u_time;
  float noise_scale = .0005 + .006 * u_scale;
  uv -= .5;
  uv *= (noise_scale * u_resolution);
  uv = rotate(uv, u_rotation * .5 * PI);
  uv /= u_pixelRatio;
  uv += .5;
  float n1 = noise(uv * 1. + t);
  float n2 = noise(uv * 2. - t);
  float angle = n1 * TWO_PI;
  uv.x += 4. * u_distortion * n2 * cos(angle);
  uv.y += 4. * u_distortion * n2 * sin(angle);
  float iterations_number = ceil(clamp(u_swirlIterations, 1., 30.));
  for (float i = 1.; i <= iterations_number; i++) {
    uv.x += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1.5 * uv.y);
    uv.y += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1. * uv.x);
  }
  float proportion = clamp(u_proportion, 0., 1.);
  float shape = 0.;
  float mixer = 0.;
  if (u_shape < .5) {
    vec2 checks_shape_uv = uv * (.5 + 3.5 * u_shapeScale);
    shape = .5 + .5 * sin(checks_shape_uv.x) * cos(checks_shape_uv.y);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else if (u_shape < 1.5) {
    vec2 stripes_shape_uv = uv * (.25 + 3. * u_shapeScale);
    float f = fract(stripes_shape_uv.y);
    shape = smoothstep(.0, .55, f) * smoothstep(1., .45, f);
    mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
  } else {
    float sh = 1. - uv.y;
    sh -= .5;
    sh /= (noise_scale * u_resolution.y);
    sh += .5;
    float shape_scaling = .2 * (1. - u_shapeScale);
    shape = smoothstep(.45 - shape_scaling, .55 + shape_scaling, sh + .3 * (proportion - .5));
    mixer = shape;
  }
  vec4 color_mix = blend_colors(u_color1, u_color2, u_color3, mixer, 1. - clamp(u_softness, 0., 1.), .01 + .01 * u_scale);
  fragColor = vec4(color_mix.rgb, color_mix.a);
}`;

type Rgba = [number, number, number, number];
/** Préréglage « Prism » de l'original (couleurs adaptées au thème : la première est transparente ;
 *  proportion 35 au lieu de 1 : sur fond transparent, le bleu doit occuper plus de place pour se voir) */
const PRISM = { rotation: -50, proportion: 45, scale: 0.3, speed: 30, distortion: 0, swirl: 50, swirlIterations: 16, softness: 47, offset: -299, shape: 0, shapeSize: 45 };
const COULEURS: Record<'clair' | 'sombre', [Rgba, Rgba, Rgba]> = {
  clair: [[0.96, 0.96, 0.95, 0], [0.40, 0.70, 1.00, 0.50], [0.15, 0.42, 0.92, 0.55]],
  sombre: [[0.02, 0.02, 0.02, 0], [0.40, 0.70, 1.00, 0.50], [0.85, 0.93, 1.00, 0.45]],
};
/** Part de la résolution de l'écran calculée (le motif est flou : la moitié suffit) */
const DEFINITION = 0.5;
const PAS = 1000 / 60;

function shader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

/** Lance le fond dans le canevas. Renvoie une fonction d'arrêt (à appeler avant de quitter la page). */
export function lancerDegrade(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return () => {};
  const vs = shader(gl, gl.VERTEX_SHADER, VS);
  const fs = shader(gl, gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return () => {};
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { time: u('u_time'), res: u('u_resolution'), pr: u('u_pixelRatio'), c1: u('u_color1'), c2: u('u_color2'), c3: u('u_color3') };
  gl.uniform1f(u('u_scale'), PRISM.scale);
  gl.uniform1f(u('u_rotation'), (PRISM.rotation * Math.PI) / 180);
  gl.uniform1f(u('u_proportion'), PRISM.proportion / 100);
  gl.uniform1f(u('u_softness'), PRISM.softness / 100);
  gl.uniform1f(u('u_shape'), PRISM.shape);
  gl.uniform1f(u('u_shapeScale'), PRISM.shapeSize / 100);
  gl.uniform1f(u('u_distortion'), PRISM.distortion / 50);
  gl.uniform1f(u('u_swirl'), PRISM.swirl / 100);
  gl.uniform1f(u('u_swirlIterations'), PRISM.swirl === 0 ? 0 : PRISM.swirlIterations);

  const racine = document.documentElement;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const couleurs = () => {
    const [a, b, c] = COULEURS[racine.classList.contains('dark') ? 'sombre' : 'clair'];
    gl.uniform4f(U.c1, ...a); gl.uniform4f(U.c2, ...b); gl.uniform4f(U.c3, ...c);
  };
  // Taille de dessin : moitié des pixels CSS ; u_pixelRatio garde la taille du motif de l'original
  const dimensionner = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * DEFINITION));
    const h = Math.max(1, Math.round(canvas.clientHeight * DEFINITION));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.res, w, h);
    gl.uniform1f(U.pr, DEFINITION);
  };
  let temps = 0; // secondes d'animation (ne compte pas les pauses)
  const dessiner = () => {
    gl.uniform1f(U.time, temps * (PRISM.speed / 100) * 5 + PRISM.offset * 0.01);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  couleurs();
  dimensionner();

  let rAF = 0, avant = 0, arrete = false, vu = true;
  const boucle = (now: number) => {
    rAF = requestAnimationFrame(boucle);
    const dt = now - avant;
    if (dt < PAS - 2) return;
    avant = now;
    temps += Math.min(dt, 50) / 1000;
    dessiner();
  };
  const demarrer = () => { if (arrete || calme || rAF || document.hidden || !vu) return; avant = performance.now(); rAF = requestAnimationFrame(boucle); };
  const pause = () => { cancelAnimationFrame(rAF); rAF = 0; };
  dessiner();
  demarrer();

  // Changement de thème : nouvelles couleurs
  let sombre = racine.classList.contains('dark');
  const mo = new MutationObserver(() => {
    if (racine.classList.contains('dark') === sombre) return;
    sombre = !sombre;
    couleurs(); dessiner();
  });
  mo.observe(racine, { attributes: true, attributeFilter: ['class'] });
  const ro = new ResizeObserver(() => { dimensionner(); dessiner(); });
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { vu = e.isIntersecting; vu ? demarrer() : pause(); });
  io.observe(canvas);
  const visibilite = () => (document.hidden ? pause() : demarrer());
  document.addEventListener('visibilitychange', visibilite);

  return () => {
    arrete = true;
    pause();
    mo.disconnect(); ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', visibilite);
    gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs); gl.deleteBuffer(buf);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
