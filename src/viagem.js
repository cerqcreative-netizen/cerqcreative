/* A viagem: um mundo só, percorrido pela rolagem.
   olho do pavão > floresta > lago > mergulho > baleia > fundo do mar > pôsteres > celular > subida > céu */
import * as T from 'three';

const D = 1 / Math.tan(Math.PI / 12), IMG = 'assets/img/';
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

/* duração de cada trecho, em telas; o texto de cada parte está no index.html */
export const PARADAS = { inicio: 0, servicos: 2.95, trabalhos: 13.5, processo: 19.6 };
const FIM = 25;

const ONDA = `
uniform float sup, tempo, asp;
float linha(float x){ x *= asp; return sup + .011*sin(x*5.+tempo*1.3) + .007*sin(x*11.-tempo*1.9) + .004*sin(x*23.+tempo*2.7); }`;

const VERT = `
uniform float tempo, onda, dobra, eixo; varying vec2 u;
void main(){ u = uv; vec3 p = position;
  float d = uv.x - eixo; if (dobra != 0.) { p.x = (eixo - .5) + d*cos(dobra); p.z += abs(d)*sin(dobra); }
  float k = 1. - uv.y; p.x += onda * k*k * sin(uv.y*7. + tempo*1.5); p.y += onda*.25*sin(uv.x*6. + tempo*1.1);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;

const FRAG = `
uniform sampler2D t, t2; uniform float a, luz, nevoa, borrao, furo, cantos, corte, prop, estica; uniform vec3 cor; uniform vec2 tela;
varying vec2 u; ${ONDA}
void main(){
  float v = 1. - (1. - u.y)*estica, w = v; if (estica > 1. && v < .06) { float q = mod((.06 - v)/.42, 2.); w = .06 + .42*min(q, 2. - q); } vec4 c = texture2D(t, vec2(u.x, w), borrao); if (estica > 1.) c.rgb *= 1. - .6*smoothstep(.3, -1.1, v);
  if (furo >= 0.) { /* olho do pavão: detalhe em alta e a pupila que abre para a floresta */
    vec2 o = (u - vec2(.4577, .4756)) * vec2(1., 1./prop), q = o / .2209;
    float m = 1. - smoothstep(.72, .96, max(abs(q.x), abs(q.y)));
    c.rgb = mix(c.rgb, texture2D(t2, q*.5 + .5).rgb, m); c.a = max(c.a, m*step(length(q), .62));
    c.a *= smoothstep(furo*.86, furo, length(o) + .0001);
  }
  if (cantos > 0.) { vec2 q = abs(u-.5)*vec2(1., 1./prop) - vec2(.5, .5/prop) + cantos; float d = length(max(q, 0.)) - cantos; c.a *= 1. - smoothstep(-.003, .003, d); c.rgb += .22*smoothstep(-.007, -.002, d); }
  vec2 s = gl_FragCoord.xy / tela; float l = linha(s.x);
  if (corte > 0.) c.a *= smoothstep(-.002, .003, s.y - l); if (corte < 0.) c.a *= smoothstep(-.002, .003, l - s.y);
  gl_FragColor = vec4(mix(c.rgb*luz, cor, nevoa), c.a*a);
}`;

const FUNDO = `
uniform sampler2D A, B, M, F, C; uniform float troca, claro, zoomA, zoomB, prof, raio, sobe; uniform vec2 mouse; varying vec2 u; ${ONDA}
vec3 cobre(sampler2D x, vec2 p, float r, float z){ p -= .5; p /= z; if (asp > r) p.y *= r/asp; else p.x *= asp/r; return texture2D(x, p + .5).rgb; }
float ru(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
float no(float x){ float i = floor(x), f = fract(x); return mix(ru(vec2(i, 1.)), ru(vec2(i+1., 1.)), f*f*(3.-2.*f)); }
void main(){
  vec2 p = u + mouse; float l = linha(u.x), d = l - u.y;
  vec3 cima = mix(cobre(A, p - vec2(0., sobe), 1.5, zoomA), cobre(B, p - vec2(0., sobe), 1.5, zoomB), troca); cima = mix(cima, vec3(.88,.94,1.), claro*(.2 + .25*u.y));
  vec2 q = p + .006*vec2(sin(u.y*22. + tempo*1.4), cos(u.x*18. + tempo*1.1));
  vec2 mq = vec2(q.x, 1. - d*.62 + (q.y - u.y)); float some = smoothstep(.95, 1.55, d);
  vec3 agua = mix(cobre(M, vec2(mq.x, clamp(mq.y, .06, .995)), 1.72, 1.12), vec3(.022,.06,.23), some);
  vec3 fundo = cobre(F, q + vec2(0., -prof*.06), 1.5, 1.18);
  agua = mix(agua + fundo*.35, fundo, smoothstep(.15, .95, prof));
  float an = (u.x - .5)*asp / (1.75 - u.y), r = no(an*9. + tempo*.16)*no(an*21. - tempo*.23);
  agua += vec3(.30,.52,1.)*r*raio*smoothstep(-.1, 1., u.y)*1.1;
  vec2 cq = vec2(u.x*asp, u.y)*1.1; float ca = texture2D(C, fract(cq*.45 + vec2(tempo*.012, sobe*.2) + .02*sin(cq.yx*9. + tempo))).b;
  agua += vec3(.2,.45,1.)*ca*.16*raio*smoothstep(.2, 1., u.y);
  agua += vec3(.45,.7,1.)*exp(-max(d, 0.)*9.)*.35;
  vec3 c = mix(cima, agua, smoothstep(-.0015, .0015, d));
  float v = length((u - .5)*vec2(1., .9)); c *= 1. - .42*smoothstep(.35, .85, v)*step(0., d) - .25*(1. - claro)*smoothstep(.4, .85, v)*(1. - step(0., d));
  gl_FragColor = vec4(c, 1.);
}`;

/* a pele da água: o fio claro na linha, por cima de tudo */
const PELE = `varying vec2 u; ${ONDA}
void main(){ float d = linha(u.x) - u.y; float b = exp(-abs(d)*260.)*.95 + exp(-abs(d - .012)*90.)*.4*step(0., d) + exp(-abs(d-.03)*30.)*.22*step(0., d);
  b *= .75 + .25*sin(u.x*asp*30. + tempo*3.)*sin(u.x*asp*13. - tempo*2.); gl_FragColor = vec4(.78,.9,1., clamp(b, 0., 1.)); }`;

const POV = `
attribute vec3 r; uniform float tempo, caminho, bolha, jorro, asp, px, dir; varying float f, b; 
void main(){ float par = .35 + r.z*1.3;
  float y = fract(r.y + tempo*(.012 + .05*bolha*r.z)*dir + caminho*par*.42), x = fract(r.x + .02*sin(tempo*.6 + r.y*30.));
  vec2 p = vec2(x, y)*2.2 - 1.1; float j = jorro * step(.35, r.x);
  p.x = mix(p.x, (r.z - .5)*1.1/max(asp, .8) + p.x*.18, j); p.y = mix(p.y, p.y*1.1 - .1, j);
  gl_Position = vec4(p, 0., 1.); b = bolha; f = (.35 + .65*r.z)*(.7 + .3*sin(tempo*2. + r.x*40.));
  gl_PointSize = px*(2. + 9.*r.z*r.z*(1. + bolha*1.2) + 16.*j*r.y); }`;
const POF = `
uniform float a, sup; uniform vec2 tela; varying float f, b;
void main(){ if (b > 0. && gl_FragCoord.y/tela.y > sup) discard; vec2 q = gl_PointCoord*2. - 1.; float d = length(q); if (d > 1.) discard;
  float ponto = exp(-d*d*4.), anel = smoothstep(.62, .88, d)*smoothstep(1., .9, d)*.85 + exp(-dot(q - vec2(-.35,-.4), q - vec2(-.35,-.4))*22.) + .07;
  gl_FragColor = vec4(.76,.88,1., mix(ponto, anel, b)*f*a); }`;

export function viagem(fazCelular) {
  const raiz = document.documentElement, $ = s => document.querySelector(s), canvas = $('#mundo3d');
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  raiz.classList.add('viaja');
  r.toneMapping = T.ACESFilmicToneMapping; r.setClearColor(0x050c2a, 1); r.sortObjects = true;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40); cam.position.z = D;
  let L = 1, A = 1, H = 1, topo = 0, asp = 1, P = false, U = 700, dpr = 1;
  const comum = { tempo: { value: 0 }, sup: { value: -.3 }, asp: { value: 1 }, tela: { value: new T.Vector2() } };

  /* texturas: as da abertura primeiro, o resto enquanto a pessoa olha */
  const carr = new T.TextureLoader(), vazia = new T.DataTexture(new Uint8Array([5, 12, 42, 0]), 1, 1); vazia.needsUpdate = true;
  const peq = Math.min(innerWidth, innerHeight) < 600, leve = n => peq ? n + '-m' : n;
  const pega = (n, uso) => new Promise(ok => carr.load(IMG + n + '.webp', t => { t.anisotropy = 4; t.colorSpace = T.NoColorSpace; r.initTexture(t); uso(t); ok(t); }, undefined, () => ok()));

  const tudo = new T.PlaneGeometry(2, 2), cheio = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const u0 = v => ({ value: v });
  const fu = { ...comum, A: u0(vazia), B: u0(vazia), M: u0(vazia), F: u0(vazia), C: u0(vazia), troca: u0(0), claro: u0(0), zoomA: u0(1.1), zoomB: u0(1.1), prof: u0(0), raio: u0(0), sobe: u0(0), mouse: u0(new T.Vector2()) };
  const plano = (frag, un, ordem, extra) => { const m = new T.Mesh(tudo, new T.ShaderMaterial({ vertexShader: cheio, fragmentShader: frag, uniforms: un, depthTest: false, depthWrite: false, transparent: true, ...extra })); m.renderOrder = ordem; m.frustumCulled = false; cena.add(m); return m; };
  plano(FUNDO, fu, 0); const pele = plano(PELE, comum, 44, { blending: T.AdditiveBlending });

  const folha1 = new T.PlaneGeometry(1, 1, 28, 28);
  function sprite(prop, ordem, o = {}) {
    const un = { ...comum, t: u0(vazia), t2: u0(vazia), a: u0(1), luz: u0(1), nevoa: u0(0), borrao: u0(0), furo: u0(-1), cantos: u0(0), estica: u0(1), corte: u0(0), prop: u0(prop), cor: u0(new T.Vector3(.02, .06, .24)), onda: u0(0), dobra: u0(0), eixo: u0(.5), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, u0(v)])) };
    const m = new T.Mesh(folha1, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: un, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }));
    m.renderOrder = ordem; m.frustumCulled = false; cena.add(m);
    return { m, u: un, prop, /* x, y e largura em meias alturas de tela, já corrigidos pela profundidade */
      poe(x, y, w, z = 0, giro = 0, a = 1) { const k = (D - z) / D; m.visible = a > .004; un.a.value = a; m.position.set(x * k, y * k, z); m.scale.set(w * k, w * k / this.prop, w * k); m.rotation.z = giro; return this; } };
  }
  const usa = (n, ...s) => pega(n, t => s.forEach(x => { x.u.t.value = t; x.prop = t.image.width / t.image.height; x.u.prop.value = x.prop; }));

  const pavao = sprite(1.026, 20, { furo: 0 }), borb = sprite(1.519, 22, { eixo: .507 }), ave = sprite(.927, 24), tronco = sprite(2.3, 22, { estica: 2.8 });
  const mini = [0, 1, 2].map(i => sprite(1.519, 18 + (i === 2 ? 22 : 0), { eixo: .507, borrao: 1 + i }));
  const folhas = [0, 1, 2, 3].map(() => sprite(.92, 40, { borrao: 3.2, luz: .8 }));
  const baleia = sprite(.634, 20, { onda: .035 }), agua = sprite(.675, 21, { onda: .03 }), aguas = [0, 1, 2, 3].map(i => sprite(.675, i === 3 ? 41 : 12, { onda: .04, borrao: i === 3 ? 4 : 3 }));
  const arara = sprite(1.856, 24, { eixo: .53 });
  const posters = Array.from({ length: 6 }, () => sprite(.8, 23, { cantos: .035 }));

  /* palavras gigantes, na mesma letra dos pôsteres */
  const palavra = (linhas, claro) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), s = 420, gap = -.045 * s; g.font = `300 ${s}px "Space Grotesk"`;
    const larg = l => [...l].reduce((w, x) => w + g.measureText(x).width + gap, 0), W = Math.max(...linhas.map(larg)) + 30, lh = s * .84;
    c.width = Math.ceil(W); c.height = Math.ceil(lh * linhas.length); const h = g; h.font = `300 ${s}px "Space Grotesk"`; h.textBaseline = 'alphabetic';
    linhas.forEach((l, i) => { const y = lh * i + s * .77, gr = h.createLinearGradient(0, y - s * .7, 0, y); (claro ? [[0, '#fff'], [.55, '#ffffffe0'], [1, '#ffffff30']] : [[0, '#f4f7ff'], [.5, '#c3d5ffc0'], [1, '#7fa2ff20']]).forEach(k => gr.addColorStop(...k)); h.fillStyle = gr; let x = (W - larg(l)) / 2; for (const q of l) { h.fillText(q, x, y); x += h.measureText(q).width + gap; } });
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; const sp = sprite(c.width / c.height, 10); sp.u.t.value = t; return sp;
  };
  let pal = null;

  /* brilho e estrela-guia */
  const desenho = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n / 2); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t; };
  const halo = desenho(256, (g, m) => { const q = g.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, '#5f95ffcc'); q.addColorStop(.35, '#3a6cff66'); q.addColorStop(1, '#1f4fff00'); g.fillStyle = q; g.fillRect(0, 0, 2 * m, 2 * m); });
  const astro = desenho(256, (g, m) => { let q = g.createRadialGradient(m, m, 0, m, m, m * .7); q.addColorStop(0, '#dfeaff99'); q.addColorStop(.25, '#6fa8ff55'); q.addColorStop(1, '#1f4fff00'); g.fillStyle = q; g.fillRect(0, 0, 2 * m, 2 * m); g.fillStyle = '#fff'; g.shadowColor = '#9dbeff'; g.shadowBlur = 14; const R = m * .62, k = m * .035; g.beginPath(); g.moveTo(m, m - R); g.quadraticCurveTo(m + k, m - k, m + R, m); g.quadraticCurveTo(m + k, m + k, m, m + R); g.quadraticCurveTo(m - k, m + k, m - R, m); g.quadraticCurveTo(m - k, m - k, m, m - R); g.fill(); });
  const luzS = sprite(1, 15), guia = sprite(1, 46); luzS.u.t.value = halo; guia.u.t.value = astro; [luzS, guia].forEach(s => { s.m.material.blending = T.AdditiveBlending; });
  const N = 56, rg = new T.BufferGeometry(), rp = new Float32Array(N * 6), rk = new Float32Array(N * 2), ri = [];
  for (let i = 0; i < N; i++) { rk[i * 2] = rk[i * 2 + 1] = 1 - i / (N - 1); if (i < N - 1) { const p = i * 2; ri.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } }
  rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('k', new T.BufferAttribute(rk, 1)); rg.setIndex(ri);
  const rastroU = { a: u0(1) }, rastro = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: rastroU, vertexShader: 'attribute float k; varying float v; void main(){ v = k; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'uniform float a; varying float v; void main(){ gl_FragColor = vec4(mix(vec3(.12,.31,1.), vec3(.86,.93,1.), v*v), v*v*.8*a); }', transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
  rastro.renderOrder = 45; rastro.frustumCulled = false; cena.add(rastro);

  /* poeira, bolhas e neve do mar */
  const np = peq ? 90 : 170, pg = new T.BufferGeometry(), pr = new Float32Array(np * 3).map(() => Math.random());
  pg.setAttribute('position', new T.BufferAttribute(new Float32Array(np * 3), 3)); pg.setAttribute('r', new T.BufferAttribute(pr, 3));
  const po = { ...comum, a: u0(0), caminho: u0(0), bolha: u0(0), jorro: u0(0), px: u0(1), dir: u0(1) };
  const pontos = new T.Points(pg, new T.ShaderMaterial({ uniforms: po, vertexShader: POV, fragmentShader: POF, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending })); pontos.renderOrder = 43; pontos.frustumCulled = false; cena.add(pontos);

  /* celular */
  const fone = fazCelular(r, cena); cena.add(fone.g); fone.g.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 25; } });
  const zfone = document.createElement('div'); zfone.className = 'pega-fone'; zfone.setAttribute('aria-hidden', 'true'); $('#trabalhos').prepend(zfone);
  let giroF = 0, velF = 0, preso = false, x0 = 0, andou = 0;
  zfone.addEventListener('pointerdown', e => { preso = true; x0 = e.clientX; andou = 0; zfone.setPointerCapture(e.pointerId); });
  zfone.addEventListener('pointermove', e => { if (!preso) return; const d = e.clientX - x0; x0 = e.clientX; andou += Math.abs(d); giroF += d * .011; velF = d * .011 * 60; });
  const solta = e => { if (preso && andou < 6 && e.type === 'pointerup') vaiTela((fone.atual + 1) % 3); preso = false; };
  zfone.addEventListener('pointerup', solta); zfone.addEventListener('pointercancel', solta);

  /* texto: cada bloco tem hora de entrar e de sair */
  const guardado = new Map();
  const mostra = (el, a, y = 0) => { const k = a.toFixed(3) + '|' + y.toFixed(1); if (guardado.get(el) === k) return; guardado.set(el, k); el.style.opacity = a.toFixed(3); el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; el.style.visibility = a < .02 ? 'hidden' : 'visible'; };
  const CARTOES = [['.vista .vidro', -1, -.5, .12, .55], ['.forma .vidro', 2.5, 2.85, 3.95, 4.2, [2.5, 3.35]], ['.foco .vidro', 4.95, 5.3, 6.5, 6.75, [4.95, 5.85]], ['.mundo .vidro', 8.55, 8.9, 9.6, 9.85], ['.luz .vidro', 11.15, 11.5, 13, 13.25, [11.15, 11.85, 12.45]], ['.galeria', 13.4, 13.75, 16.1, 16.4], ['.texto', 16.75, 17.1, 18.85, 19.1], ['.processo .cabeca', 19.1, 19.4, 22.9, 23.15]]
    .map(([s, ...t]) => ({ el: $(s), t, itens: t[4] ? [...document.querySelectorAll(s + ' .itens li')] : [] }));
  const passosEl = [...document.querySelectorAll('.processo li')], pontosNav = [...document.querySelectorAll('.mapa a')];

  /* por onde a estrela passa: [tela, x em meias larguras, y em meias alturas] */
  const ROTA = [[-1, -1.2, .9], [0, .02, .02], [.7, .12, .3], [1.5, 0, 0], [2.2, .6, .5], [3, -.1, .62], [3.8, .15, -.1], [4.5, 0, 0], [5.2, -.55, .35], [6.2, .1, .55], [6.8, .02, .1], [7.4, -.04, -.75], [8.1, -.6, .1], [8.9, .1, .35], [9.7, .55, -.3], [10.5, .1, -.6], [11.15, .34, .1], [12, .62, .35], [12.8, .2, .2], [13.6, -.75, .1], [14.4, .05, -.45], [15.2, -.7, .3], [16, 0, .4], [16.7, -.45, .75], [17.6, .8, .5], [18.6, -.8, -.4], [19.3, -.5, -.6], [20, -.87, -.1], [20.7, -.9, .02], [21.4, -.86, -.1], [22.1, -.9, .02], [22.7, -.8, .2], [23.4, 0, .5], [24.1, -.4, .3], [25, .55, .62], [27, .7, .75]];
  const rota = s => { let i = 1; while (i < ROTA.length - 2 && ROTA[i + 1][0] < s) i++; const [a, b, c, d] = [ROTA[i - 1], ROTA[i], ROTA[i + 1], ROTA[Math.min(i + 2, ROTA.length - 1)]], t = lim((s - b[0]) / (c[0] - b[0])), t2 = t * t, t3 = t2 * t;
    const q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); return [q(1) * asp * (P ? .82 : .92), q(2) * .9 + (P ? .3 * e(19.4, 19.9) * (1 - e(22.4, 22.9)) : 0)]; };

  let alvo = 0, s = -1, mx = 0, my = 0, x = 0, y = 0, acesa = 1, brilhoB = 0;
  const f = (a, b) => lim((s - a) / (b - a)), e = (a, b) => { const t = f(a, b); return t * t * (3 - 2 * t); };
  const janela = (a, b, c, d) => e(a, b) * (1 - e(c, d));
  const vaiTela = i => { const p = [17.2, 18, 18.7][i]; scrollTo({ top: p * U, behavior: 'smooth' }); };
  $('#luz').addEventListener('click', () => { acesa = acesa ? 0 : 1; $('#luz').setAttribute('aria-checked', !!acesa); $('#luz span').textContent = acesa ? 'Luz acesa' : 'Acender a luz'; });

  function mede() {
    const el = $('.palco'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const antes = s < 0 ? -1 : scrollY / U;
    L = w; A = h; asp = w / h; P = asp < .85; dpr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
    H = $('.regua').clientHeight || h; topo = 1 - 2 * (H - 16 - ($('#chamada').offsetHeight || 270)) / h; U = Math.round(H * (P ? .8 : .78)); $('.trilho').style.height = FIM * U + 'px';
    comum.asp.value = asp; comum.tela.value.set(w * dpr, h * dpr); po.px.value = dpr * h / 900 * (P ? 1.15 : 1.25);
    if (antes >= 0 && Math.abs(antes * U - scrollY) > 40 && L !== mede.l) scrollTo(0, antes * U); mede.l = L; guardado.clear();
  }

  function quadro(t, dt) {
    comum.tempo.value = t; const W = 2 * asp, bal = Math.sin(t * .8);
    /* mundo de trás */
    const T_ = fu; let sup = -.35;
    if (s < 15) sup = mix(mix(-.35, .9, e(6.95, 7.9)), 2.6, e(9.2, 10.4)); else sup = mix(mix(2.6, 1.35, e(21, 22.7)), -.35, e(22.9, 23.95));
    comum.sup.value = sup; pele.visible = sup > -.1 && sup < 1.1;
    const cimaT = s < 1.25 ? ['pav', 'pav'] : s < 5.5 ? ['forma', 'foco'] : s < 15 ? ['foco', 'foco'] : ['voo', 'voo'];
    T_.A.value = tx[cimaT[0]] || vazia; T_.B.value = tx[cimaT[1]] || vazia; T_.troca.value = s < 1.25 ? 0 : e(4.12, 4.42);
    T_.claro.value = s > 15 ? 1 : 0; T_.zoomA.value = s < 1.25 ? 1.1 + e(.2, 1.3) * .7 : s < 15 ? mix(1.7, 1.12, e(1.2, 2.6)) + e(3.9, 4.6) * .8 : mix(1.3, 1.08, e(23, 25)); T_.zoomB.value = mix(1.5, 1.1, e(4, 5.4));
    T_.sobe.value = s < 15 ? (sup + .35) * .55 : (sup + .35) * .3; T_.prof.value = s < 15 ? e(9.1, 10.7) : 1 - e(19.5, 22.6); T_.raio.value = s < 15 ? e(7.1, 8) * (1 - .75 * e(9.3, 10.6)) + .1 : .25 + .9 * e(19.6, 22.4);
    T_.mouse.value.set(x * -.012, y * .012);
    cam.position.x = x * .11; cam.position.y = -y * .07; cam.rotation.z = Math.sin(s * 1.4) * .006;
    po.a.value = s < 6.9 ? .5 : s < 23.4 ? .85 : .85 * (1 - e(23.4, 24)); po.caminho.value = s * (s < 19.4 ? .5 : 1) - (s > 19.4 ? 9.7 : 0) * 0 ; po.bolha.value = s > 7.05 && s < 23.9 ? 1 - .7 * janela(10, 10.6, 19.5, 20.2) : 0;
    po.jorro.value = Math.max(janela(7.02, 7.25, 7.5, 8.1), janela(22.7, 23.1, 23.4, 23.9)); po.a.value *= 1 + po.jorro.value * .3;

    /* 1. olho do pavão */
    if (s < 1.9) {
      const w = P ? Math.min(1.02 * W, 1.3) : Math.min(.57 * W, 1.72), h = w / pavao.prop, z = e(.3, 1.8), k = Math.exp(z * Math.log(P ? 34 : 27));
      const ex0 = P ? W * .5 + W * .13 - w * .5423 : W / 2 + .06 - w * .5423, ey0 = P ? Math.min(topo + (H < 720 ? .29 : .38), topo + h * .4756 - .06) : -1 + h * .4756 - .02, m = e(.25, 1.1);
      const ex = mix(ex0, 0, m) + x * .02, ey = mix(ey0, 0, m) + (1 - m) * .012 * bal;
      pavao.u.furo.value = .0466 * f(1.24, 1.72) * 1.02; pavao.u.luz.value = 1 - .25 * e(1, 1.4);
      pavao.poe(ex + .0423 * w * k, ey + (.5 - .4756) * -1 * h * k + h * k * 0, w * k, .12, 0, 1 - e(1.74, 1.88));
      pavao.m.position.y = (ey + .0244 * h * k) * (D - .12) / D;
      const g = janela(-1, -.5, .5, 1.1); luzS.poe(ex, ey, w * 1.5 * (1 + z), -.4, 0, .7 * g);
    } else { pavao.m.visible = false; luzS.m.visible = false; }
    const deitada = P ? .92 : .84;
    const fala = (p, larg, cx, cy, a, z) => { const w = Math.min(larg * W, (P ? .74 : 1.25) * p.prop * (p.max || 1)); p.poe(cx, cy, w, z, 0, a); };
    fala(pal.vista, deitada + .02, P ? 0 : -.05 * W * .3, P ? .52 : .56, 1 - e(.45, .95), -.5); if (pal.vista.m.visible) pal.vista.m.scale.multiplyScalar(1 + e(.2, 1) * .35);

    /* 2. floresta e borboleta */
    const c1 = 1 - e(4.1, 4.4); fala(pal.forma, .93, 0, (P ? .56 : .42) + e(3.9, 4.4) * .3, e(1.55, 2.2) * c1, -.8 + e(3.8, 4.4) * .8);
    if (s > 1.2 && s < 4.8) {
      const v = e(1.35, 2.55), sai = e(3.95, 4.62), bw = (P ? 1.02 * W : Math.min(.56 * W, 1.75));
      const bx = mix(mix(.75 * asp, P ? 0 : -.36 * asp, v) + Math.sin(v * 3.1) * -.3, 0, sai), by = mix(mix(.75, P ? .12 : -.16, v) + Math.sin(v * 6.2) * .16, -.25, sai) + bal * .018;
      const anda = Math.max(Math.sin(v * Math.PI), sai * (1 - sai) * 3, .06 + .3 * janela(3.1, 3.2, 3.3, 3.5)); borb.u.dobra.value = .1 + (.55 + .55 * Math.sin(t * (5 + 7 * anda))) * lim(anda + .12) * 1.05 * (1 - sai * .8);
      borb.u.nevoa.value = .55 * (1 - v); borb.u.borrao.value = sai * 2.5; borb.poe(bx, by, bw * mix(.12, 1, v) * Math.exp(sai * 2.35), .1, mix(-.5, -.1, v), e(1.3, 1.6) * (1 - e(4.42, 4.64)));
    } else borb.m.visible = false;
    mini.forEach((b, i) => { const a = janela(1.6, 2.1, 3.9, 4.4) * .85, q = s * .5 + i * 2.1; b.u.dobra.value = .5 + .6 * Math.sin(t * (9 + i) + i); b.poe(asp * (.8 * Math.sin(q * 1.3 + i) + .1), .35 + .45 * Math.cos(q + i * 1.7), [.13, .09, .34][i] * (P ? .8 : 1), 0, .3 * Math.sin(q * 2), a); });
    folhas.forEach((o, i) => { const l = i % 2 ? 1 : -1, c = i < 2 ? -1 : 1, v = e(1.3, 2.4), z = e(3.6, 4.6), a = janela(1.25, 1.7, 4.3, 4.6); o.poe(l * (asp * (1.02 - .1 * v) + (P ? .42 : .22) + z * 1.6), c * (.86 + z * .6) + bal * .01 * l, (P ? .85 : 1.25) * (1.25 - .25 * v + z), .3, [2.2, -.9, .5, 3.6][i] + s * .06 * l, a); });

    /* 3. lago e mergulho do martim-pescador */
    const desce = (sup + .35) * 2, lago = s < 15; fala(pal.foco, P ? .92 : .8, P ? 0 : -.05 * asp, (P ? .56 : .36) + desce, lago ? e(4.35, 5) : 0, -.8); pal.foco.u.corte.value = 1;
    if (s > 4.2 && s < 8.2) {
      const v = e(4.3, 5.15), w = P ? .72 * W : Math.min(.42 * W, 1.24), tw = w * 1.24, bx = P ? .14 * asp : asp * .98 - tw * .52, by = (P ? .2 : -.1) - (1 - v) * 1.3;
      const m = f(6.45, 7.35), sobeA = Math.sin(lim(m * 2.6) * Math.PI) * .16, cai = lim((m - .22) / .78); const q = cai * cai;
      tronco.u.corte.value = 1; const es = P ? 4.6 : 2.8; tronco.u.estica.value = es; tronco.prop = 2.3 / es; tronco.poe(bx + w * .13, by - w * .7 - tw / 4.6 * (es - 1) + desce, tw, .05, 0, e(4.25, 4.5));
      ave.u.onda.value = 0; ave.poe(mix(bx, -.04 * asp, 1 - (1 - cai) * (1 - cai)), by + sobeA - q * 1.9 + bal * .004, w * (1 + .12 * Math.sin(m * Math.PI)), .06, 1.12 * e(6.5, 6.95), 1 - e(7.35, 7.6));
      ave.u.borrao.value = q * 1.6;
    } else { tronco.m.visible = false; ave.m.visible = false; }

    /* 4. baleia: desce com a gente e depois guia a subida */
    const ma = janela(8, 8.6, 9.75, 10.2); fala(pal.mundo, .94, 0, (P ? -.1 : .12) + e(9.4, 10.2) * 1.5, ma, -.7);
    if (s > 7.4 && s < 10.6) { const v = e(7.5, 8.75), o = e(9.4, 10.5), h = P ? 1.04 : 1.62; baleia.u.nevoa.value = .85 * (1 - v) + .1; baleia.u.luz.value = 1.12; baleia.poe(mix(-1.1 * asp, P ? -.04 * asp : -.2 * asp, v) + o * .3, mix(-1, P ? .3 : .02, v) + o * 2.6 + bal * .025, h * baleia.prop * mix(.35, 1, v) * (1 + o * .25), 0, mix(-.75, .05, v) + bal * .02 - o * .2, e(7.45, 7.9)); }
    else if (s > 19.3 && s < 24.2) { const v = e(19.05, 20.2), o = e(22.85, 23.9), h = P ? 1.15 : 1.7; baleia.u.nevoa.value = .75 * (1 - v) + (P ? .42 : .06); baleia.u.luz.value = 1.25; baleia.poe(mix(1.2 * asp, P ? .34 * asp : .46 * asp, v) - o * .2 * asp, mix(-1.3, -.12, v) + bal * .03 + o * 2.7, h * baleia.prop * mix(.6, 1, v), 0, mix(-.5, .02, v) + bal * .025, 1); }
    else baleia.m.visible = false;

    /* 5. fundo do mar: a água-viva acende */
    if (s > 9.7 && s < 16.8) {
      const v = e(9.9, 11), o = e(12.95, 13.9), h = P ? .98 : 1.3; brilhoB += (acesa - brilhoB) * Math.min(dt * 5, 1); const l = Math.max(e(11.05, 11.45) * brilhoB, o);
      const jx = mix(P ? .02 * asp : .36 * asp, P ? .5 * asp : -.95 * asp, o), jy = mix(-1.9, P ? .36 : .14, v) + o * (P ? -1.15 : .3) + bal * .045 + e(16, 16.8) * 1.4;
      agua.u.luz.value = mix(.2, 1.16, l); agua.u.nevoa.value = o * .35; agua.u.borrao.value = o * 2; agua.poe(jx, jy, h * agua.prop * mix(1, .5, o), .05, .03 * bal, 1);
      luzS.poe(jx, jy, h * (1.9 + .08 * Math.sin(t * 1.7)) * mix(1, .7, o), -.3, 0, l * .95);
      fala(pal.luz, P ? .9 : .52, P ? 0 : .37 * asp, P ? .02 : -.14, janela(10.3, 11, 12.9, 13.3) * mix(.14, 1, l), -.5);
    } else { agua.m.visible = false; if (s > 1.9) luzS.m.visible = false; pal.luz.m.visible = false; }
    aguas.forEach((o, i) => { const a = janela(9.7 + i * .15, 10.6, 19, 20) * [.5, .42, .36, .8][i], q = t * .05 + i * 1.7 + s * .22; o.u.luz.value = .85; o.poe(asp * [-.7, .82, -.25, .98][i] + Math.sin(q) * .12, ((q * .42 + i * .63) % 2.8) - 1.4, [.3, .22, .16, .75][i], 0, .2 * Math.sin(q * 2), a); });

    /* 6. carrossel dos pôsteres em espiral */
    if (s > 13 && s < 17.2) {
      const q = mix(-1.6, 5.2, f(13.15, 15.95)), qs = Math.round(q) + Math.sign(q - Math.round(q)) * Math.pow(Math.abs(q - Math.round(q)) * 2, 1.7) / 2, o = e(16, 16.9), h = P ? 1.02 : 1.42, R = P ? .85 : 1.35, cx = P ? 0 : -.43 * asp;
      posters.forEach((p, i) => { const d = i - qs, th = d * .95, z = Math.cos(lim(th, -3.1, 3.1)) * R - R - Math.max(0, Math.abs(th) - 2.4) * .8, k = D / (D - z); const lon = Math.abs(d);
        p.m.renderOrder = 23 + z * .1; p.u.nevoa.value = lim((lon - .4) * .3, 0, .8); p.u.borrao.value = lim(lon - .8, 0, 2.5); p.u.luz.value = 1 + .12 * lim(1 - lon);
        const a = lim(3.1 - lon) * e(13.1, 13.5) * (1 - e(16.3, 16.85)); p.m.visible = a > .004; p.u.a.value = a; const yy = -d * (P ? .13 : .2) + (P ? -.2 : -.03) + bal * .012;
        p.m.position.set(cx + Math.sin(lim(th, -3.1, 3.1)) * R * (d > 0 && !P ? .5 : 1) + o * d * .5, yy + o * (i % 2 ? 1.6 : -1.6), z); p.m.scale.set(h * .8, h, 1); p.m.rotation.set(0, lim(th, -1.25, 1.25) * .75, -d * .03); });
    } else posters.forEach(p => { p.m.visible = false; });

    /* 7. celular */
    if (s > 16 && s < 20.2) {
      const v = e(16.25, 17.1), o = e(18.95, 19.7); fone.g.visible = true; fone.mostra(s < 17.75 ? 0 : s < 18.45 ? 1 : 2, dt);
      if (!preso) { giroF += velF * dt; velF *= Math.exp(-2.4 * dt); const a = Math.round(giroF / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(velF) < .8) giroF += (a - giroF) * Math.min(dt * 1.6, 1); }
      const h = P ? (H < 720 ? .21 : .245) : .385; fone.g.scale.setScalar(h); fone.g.position.set(P ? 0 : -.42 * asp, mix(-2.2, P ? (H < 720 ? .27 : .16) : -.04, v) - o * 2.4 + bal * .015, .1);
      fone.g.rotation.set(.06 + y * .12, -.36 + giroF - (1 - v) * 5 - fone.volta + x * .4 + Math.sin(t * .5) * .07, .05);
    } else fone.g.visible = false;

    /* 9. céu */
    if (s > 23.1) { const v = e(23.35, 24.7); fala(pal.voo, P ? .92 : .74, 0, P ? .52 : .3, e(23.7, 24.4), -.7); arara.u.dobra.value = (.22 + .3 * Math.sin(t * (2.2 + 3 * (1 - v)))) * mix(1.4, .8, v); arara.u.corte.value = 0; arara.u.nevoa.value = 0; arara.poe(mix(-1.5 * asp, 0, v), mix(-.5, P ? .34 : .16, v) + Math.sin(v * Math.PI) * .2 + bal * .03, (P ? 1.05 * W : Math.min(.62 * W, 1.95)) * mix(.45, 1, v), .1, mix(.35, 0, v) + bal * .015, e(23.35, 23.6)); }
    else { pal.voo.m.visible = arara.m.visible = false; }

    /* estrela-guia e rastro */
    const cabe = [], passo = .62 / N, ga = (s < 23.6 ? 1 : 1 - e(23.6, 24.4)) * (1 - janela(1.42, 1.6, 1.62, 1.8)) * mix(.35, 1, e(.02, .3)); for (let i = 0; i <= N; i++) cabe.push(rota(s - i * passo));
    const tr = Math.sin(t * 1.9) * .01; for (let i = 0; i < N; i++) { const [ax, ay] = cabe[i], [bx, by] = cabe[i + 1], dx = ax - bx, dy = ay - by, n = Math.hypot(dx, dy) || 1, g = .0085 * (1 - i / N); rp.set([ax - dy / n * g, ay + dx / n * g + tr, 0, ax + dy / n * g, ay - dx / n * g + tr, 0], i * 6); } rg.attributes.position.needsUpdate = true; rastroU.a.value = ga;
    guia.poe(cabe[0][0], cabe[0][1] + tr, .19 + .02 * Math.sin(t * 3), 0, t * .15, ga);

    /* textos */
    CARTOES.forEach(({ el, t: [a, b, c, d, it], itens }) => { const en = e(a, b), sa = e(c, d); mostra(el, en * (1 - sa), (1 - en) * 60 - sa * 46); if (it) { let at = 0; it.forEach((q, i) => { if (s >= q) at = i; }); itens.forEach((li, i) => { li.classList.toggle('ja', i <= at); li.classList.toggle('vez', i === at); }); } });
    if (s > 19 && s < 24) { const q = mix(0, 4, f(19.7, 22.65)), g = Math.round(q) + Math.sign(q - Math.round(q)) * Math.pow(Math.abs(q - Math.round(q)) * 2, 2) / 2, en = janela(19.25, 19.6, 22.85, 23.1); passosEl.forEach((li, i) => { const d = i - g, l = Math.abs(d); mostra(li, en * lim(1.05 - l * (P ? 1.1 : d > 0 ? 1.15 : .72)), -d * A * (P ? .24 : .25)); }); } else passosEl.forEach(li => mostra(li, 0));
    zfone.style.display = s > 16.9 && s < 19.1 ? 'block' : 'none'; raiz.classList.toggle('abrindo', s < .35);
    const onde = s < 1.5 ? 0 : s < 4.4 ? 1 : s < 7.4 ? 2 : s < 10 ? 3 : s < 13.2 ? 4 : s < 19.3 ? 5 : s < 23.4 ? 6 : 7; if (onde !== quadro.o) { quadro.o = onde; pontosNav.forEach((n, i) => { n.toggleAttribute('data-aqui', i === onde); n.classList.toggle('foi', i < onde); }); }
    r.render(cena, cam);
  }

  const tx = {}; const fd = (n, k) => pega('f-' + n, t => { tx[k || n] = t; });
  const primeiro = [fd('pav'), usa(leve('pavao'), pavao), pega('olho', t => { pavao.u.t2.value = t; }), document.fonts ? document.fonts.load('300 200px "Space Grotesk"', 'SEJAVISTAFOCRMUNDLZ') : 0];
  let rodando = false, antes = 0, lento = 0, visivel = true;
  const roda = agora => {
    if (!rodando) return; const dt = Math.min((agora - antes) / 1000, .06); lento = lento * .95 + (agora - antes) * .05; antes = agora;
    if (lento > 34 && dpr > 1 && roda.n++ > 90) { dpr = 1; r.setPixelRatio(1); r.setSize(L, A, false); comum.tela.value.set(L, A); }
    alvo = scrollY / U; s = s < 0 || Math.abs(alvo - s) > 6 ? alvo : s + (alvo - s) * (1 - Math.exp(-dt * 7.5)); x += (mx - x) * Math.min(dt * 4, 1); y += (my - y) * Math.min(dt * 4, 1);
    s = Math.min(s, FIM + 1); quadro(agora / 1000, dt); requestAnimationFrame(roda);
  }; roda.n = 0;
  const liga = () => { const on = visivel && !document.hidden; if (on && !rodando && pal) { rodando = true; antes = performance.now(); requestAnimationFrame(roda); } else if (!on) rodando = false; };
  Promise.all(primeiro).then(() => {
    pal = { vista: palavra(P ? ['SEJA', 'VISTA'] : ['SEJA VISTA']), forma: palavra(['FORMA']), foco: palavra(['FOCO']), mundo: palavra(['MUNDO']), luz: palavra(['LUZ']), voo: palavra(['VOO'], true) }; if (P) pal.vista.max = 1.02;
    const eraP = P; addEventListener('resize', () => { if (P !== eraP && !mede.t) { mede.t = 1; const n = palavra(P ? ['SEJA', 'VISTA'] : ['SEJA VISTA']); pal.vista.m.visible = false; n.max = P ? 1.02 : 1; pal.vista = n; } });
    canvas.classList.add('pronto'); liga();
    return Promise.all([fd('forma'), usa(leve('borboleta'), borb, ...mini), usa('folha', ...folhas)]);
  }).then(() => Promise.all([fd('foco'), usa('ave', ave), usa('tronco', tronco), pega('f-mundo', t => { fu.M.value = t; }), usa(leve('baleia'), baleia)]))
    .then(() => Promise.all([pega('f-luz', t => { fu.F.value = t; }), pega('f-proc', t => { fu.C.value = t; }), usa(leve('agua-viva'), agua, ...aguas), ...posters.map((p, i) => usa('poster-' + (i + 1), p)), fd('voo'), usa(leve('arara'), arara)])).then(() => raiz.classList.add('carregou'));

  mede(); new ResizeObserver(mede).observe($('.palco'));
  new IntersectionObserver(([v]) => { visivel = v.isIntersecting; liga(); }).observe($('.palco')); document.addEventListener('visibilitychange', liga);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', v => { mx = v.clientX / innerWidth - .5; my = v.clientY / innerHeight - .5; }, { passive: true });
  canvas.addEventListener('webglcontextlost', () => location.reload());
  document.querySelectorAll('[data-tela]').forEach((b, i) => b.addEventListener('click', () => vaiTela(i)));
  /* os links do menu levam ao ponto certo do caminho */
  const vai = (h, suave) => { const p = h === '#contato' ? $('#contato').getBoundingClientRect().top + scrollY - 40 : /^#p\d/.test(h) ? +h.slice(2) * U : h.slice(1) in PARADAS ? PARADAS[h.slice(1)] * U : null; if (p === null) return false; scrollTo({ top: p, behavior: suave ? 'smooth' : 'instant' }); return true; };
  document.addEventListener('click', v => { const a = v.target.closest('a[href^="#"]'); if (a && vai(a.getAttribute('href'), true)) v.preventDefault(); });
  if (location.hash.length > 1) requestAnimationFrame(() => vai(location.hash, false));
}
