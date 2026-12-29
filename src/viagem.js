/* A viagem: um caminho só, percorrido pela rolagem, com filmagens reais dos animais.
   olho do pavão > folhas > lago > mergulho > cachalote > águas-vivas > pôsteres > celular > superfície > céu */
import * as T from 'three';

const D = 1 / Math.tan(Math.PI / 12), IMG = 'assets/img/', VID = 'assets/video/';
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

/* duração de cada trecho, em telas; o texto de cada parte está no index.html */
export const PARADAS = { inicio: 0, servicos: 2.95, trabalhos: 13.5, processo: 19.6 };
const FIM = 25;

const ONDA = `
uniform float sup, tempo, asp;
float linha(float x){ x *= asp; return sup + .011*sin(x*5.+tempo*1.3) + .007*sin(x*11.-tempo*1.9) + .004*sin(x*23.+tempo*2.7); }`;

const VERT = `varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const FRAG = `
uniform sampler2D t; uniform float a, luz, nevoa, borrao, cantos, corte, prop; uniform vec3 cor; uniform vec2 tela;
varying vec2 u; ${ONDA}
void main(){
  vec4 c = texture2D(t, u, borrao);
  if (cantos > 0.) { vec2 q = abs(u-.5)*vec2(1., 1./prop) - vec2(.5, .5/prop) + cantos; float d = length(max(q, 0.)) - cantos; c.a *= 1. - smoothstep(-.003, .003, d); c.rgb += .22*smoothstep(-.007, -.002, d); }
  vec2 s = gl_FragCoord.xy / tela; float l = linha(s.x);
  if (corte > 0.) c.a *= smoothstep(-.002, .003, s.y - l); if (corte < 0.) c.a *= smoothstep(-.002, .003, l - s.y);
  gl_FragColor = vec4(mix(c.rgb*luz, cor, nevoa), c.a*a);
}`;

/* filme em tela cheia: cor nos dois terços de cima do quadro, recorte do animal no terço de baixo.
   Passa duas vezes: a cena inteira e, depois da palavra, só o animal, para a letra ficar atrás dele. */
const FILME = `
uniform sampler2D t; uniform float a, tem, so, ar, zoom, luz, corte, furo, borra, fita; uniform vec2 foco, centro, desl; varying vec2 u; ${ONDA}
vec3 pega(vec2 v){ v = clamp(v, vec2(.002), vec2(.998)); return texture2D(t, vec2(v.x, tem > .5 ? (v.y*2. + 1.)/3. : v.y)).rgb; }
void main(){
  vec2 q = u - .5; float k = asp/ar;
  if (k > 1.) q.y /= k; else if (fita > .5) q.y = (q.y - .5)/k + .5; else q.x *= k;
  vec2 v = foco + (q + .5 - centro)/zoom - desl; float l = linha(u.x), d = l - u.y;
  if (corte < 0.) v += .012*exp(-max(d, 0.)*7.)*vec2(sin(u.x*17. + tempo*1.7 + d*30.), cos(u.x*11. - tempo*1.3 + d*22.));
  float m = so > .5 ? texture2D(t, vec2(clamp(v.x, .002, .998), clamp(v.y, .004, .99)/3.)).r * step(0., v.y)*step(v.y, 1.) : 1.;
  if (so > .5 && m < .004) discard;
  vec3 c = pega(v); if (borra > 0.) { for (int i = 1; i < 7; i++) c += pega(foco + (v - foco)*(1. - borra*float(i)/6.)); c /= 7.; }
  if (furo >= 0.) m *= smoothstep(furo*.72, furo + .0005, length((v - foco)*vec2(ar, 1.)));
  if (corte > 0.) m *= smoothstep(-.0015, .0025, -d); if (corte < 0.) m *= smoothstep(-.0015, .0025, d);
  gl_FragColor = vec4(c*luz, m*a);
}`;

/* a borda da água na lente: uma faixa escura fina e o reflexo claro logo abaixo */
const PELE = `varying vec2 u; ${ONDA}
void main(){ float d = linha(u.x) - u.y; float som = exp(-pow((d + .004)*170., 2.))*.55, luz = exp(-pow((d - .009)*150., 2.))*(.45 + .25*sin(u.x*asp*9. + tempo)) + exp(-max(d, 0.)*16.)*.2*step(0., d);
  gl_FragColor = vec4(mix(vec3(.01,.04,.14), vec3(.72,.86,1.), luz/(luz + som + .001)), clamp(som + luz, 0., 1.)); }`;

export function viagem(fazCelular) {
  const raiz = document.documentElement, $ = s => document.querySelector(s), canvas = $('#mundo3d');
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  raiz.classList.add('viaja');
  r.toneMapping = T.ACESFilmicToneMapping; r.setClearColor(0x050c2a, 1); r.sortObjects = true;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40); cam.position.z = D;
  let s = -1, rodando = false, L = 1, A = 1, H = 1, topo = 0, asp = 1, P = false, U = 700, dpr = 1;
  const comum = { tempo: { value: 0 }, sup: { value: -.3 }, asp: { value: 1 }, tela: { value: new T.Vector2() } };

  /* texturas: as da abertura primeiro, o resto enquanto a pessoa olha */
  const carr = new T.TextureLoader(), vazia = new T.DataTexture(new Uint8Array([5, 12, 42, 0]), 1, 1); vazia.needsUpdate = true;

  const pega = (n, uso) => new Promise(ok => carr.load(IMG + n + '.webp', t => { t.anisotropy = 4; t.colorSpace = T.NoColorSpace; r.initTexture(t); uso(t); ok(t); }, undefined, () => ok()));

  const tudo = new T.PlaneGeometry(2, 2), cheio = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const u0 = v => ({ value: v });
  const plano = (frag, un, ordem, extra) => { const m = new T.Mesh(tudo, new T.ShaderMaterial({ vertexShader: cheio, fragmentShader: frag, uniforms: un, depthTest: false, depthWrite: false, transparent: true, ...extra })); m.renderOrder = ordem; m.frustumCulled = false; cena.add(m); return m; };
  const pele = plano(PELE, comum, 20);

  /* filmes: a foto do primeiro quadro entra na hora e o vídeo assume quando começa a rodar */
  const versao = innerWidth / innerHeight < .85 ? 'm' : 'd', filmes = [];
  function filme(nome, ordem, perto, tem = 1, fita = 1) {
    const un = { ...comum, t: u0(vazia), a: u0(0), tem: u0(tem), ar: u0(versao === 'm' ? 9 / 16 : 16 / 9), zoom: u0(1), luz: u0(1), corte: u0(0), furo: u0(-1), borra: u0(0), fita: u0(versao === 'm' ? fita : 0), foco: u0(new T.Vector2(.5, .5)), centro: u0(new T.Vector2(.5, .5)), desl: u0(new T.Vector2()) };
    const cor = plano(FILME, { ...un, so: u0(0) }, ordem), bicho = tem ? plano(FILME, { ...un, so: u0(1) }, ordem + 2) : null;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.loop = nome !== 'foco'; v.preload = 'none'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.crossOrigin = 'anonymous';
    /* baixa o arquivo inteiro (são pequenos): toca igual em qualquer servidor e repete sem pedir de novo */
    const url = VID + nome + '-' + versao + '.mp4'; let pediu = false;
    const baixa = () => { pediu = true; v.preload = 'auto'; fetch(url).then(q => q.ok ? q.blob() : Promise.reject()).then(b => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = url; }); };
    const marca = (_, q) => { f.tempo = q.mediaTime; v.requestVideoFrameCallback(marca); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(marca); else v.addEventListener('timeupdate', () => { f.tempo = v.currentTime; });
    let vt = null; const f = { nome, u: un, v, tempo: 0,

      poe(a, o = {}) { const on = a > .003; cor.visible = on; if (bicho) bicho.visible = on; un.a.value = a; if (!on) return f; un.zoom.value = o.zoom || 1; un.luz.value = o.luz ?? 1; un.corte.value = o.corte || 0; un.borra.value = o.borra || 0; un.foco.value.set(...(o.foco || [.5, .5])); un.centro.value.set(...(o.centro || o.foco || [.5, .5])); un.desl.value.set(o.dx || 0, o.dy || 0); return f; },
      cuida() { const d = s < perto[0] ? perto[0] - s : s > perto[1] ? s - perto[1] : 0; if (d < 2.2 && !pediu) baixa();
        if (d < .3 && rodando && !(nome === 'pav' && s > .95 && v.readyState > 2 && vt)) { if (v.src && v.paused && !v.ended && !f.pede) { f.pede = 1; v.play().then(() => { f.pede = 0; }, () => { setTimeout(() => { f.pede = 0; }, 1500); }); } } else if (!v.paused) v.pause();
        if (!vt && v.readyState > 2 && v.currentTime > 0) { vt = new T.VideoTexture(v); vt.colorSpace = T.NoColorSpace; vt.generateMipmaps = false; vt.minFilter = T.LinearFilter; un.t.value = vt; } } };
    cor.visible = false; if (bicho) bicho.visible = false; filmes.push(f); return f;
  }
  const fPav = filme('pav', 6, [-1, 1.95]), fForma = filme('forma', 1, [1.1, 4.7]), fFoco = filme('foco', 9, [4, 8]), fMundo = filme('mundo', 12, [6.9, 10.7]),
    fLuz = filme('luz', 3, [9.6, 13.9]), fEnx = filme('enxame', 6, [12.8, 20], 0, 0), fSobe = filme('sobe', 7, [18.9, 24], 0, 0), fVoo = filme('voo', 9, [22.8, 30]);
  const OLHO = {"d":[[0.6067,0.5867],[0.6087,0.5889],[0.6092,0.5889],[0.61,0.5889],[0.6104,0.5889],[0.6029,0.6189],[0.6025,0.6189],[0.6021,0.6189],[0.601,0.6193],[0.5848,0.6333],[0.5785,0.6296],[0.5748,0.627],[0.5744,0.6267],[0.5744,0.6267],[0.5744,0.6256],[0.574,0.6252],[0.5738,0.6244],[0.5738,0.6244],[0.5744,0.6237],[0.5852,0.6152],[0.5994,0.6048],[0.5973,0.5989],[0.5935,0.5967],[0.5938,0.5956],[0.5946,0.5956],[0.5956,0.5959],[0.5956,0.5937],[0.5965,0.5937],[0.5971,0.5944],[0.5975,0.5944],[0.5967,0.5937],[0.5867,0.5907],[0.5783,0.583],[0.574,0.58],[0.5715,0.5789],[0.5708,0.5789],[0.5704,0.5785],[0.57,0.5778],[0.57,0.5781],[0.5694,0.5778],[0.5694,0.5778],[0.5696,0.5778],[0.571,0.5778],[0.5921,0.5778],[0.5971,0.5796],[0.596,0.5807],[0.5962,0.5804],[0.5962,0.58],[0.5958,0.5793],[0.5956,0.5789],[0.5954,0.5796],[0.5958,0.5804]],"m":[[0.4421,0.6638],[0.4472,0.6659],[0.4486,0.6659],[0.45,0.6659],[0.4509,0.6656],[0.4352,0.6898],[0.4347,0.6898],[0.4343,0.6896],[0.431,0.6901],[0.3931,0.701],[0.3769,0.6977],[0.3671,0.6964],[0.3662,0.6956],[0.3657,0.6953],[0.3667,0.6953],[0.3653,0.6948],[0.3653,0.6938],[0.3653,0.694],[0.3662,0.6935],[0.3944,0.6867],[0.4282,0.6781],[0.4231,0.6734],[0.4134,0.6711],[0.4148,0.6708],[0.4162,0.6708],[0.4185,0.6711],[0.4194,0.6698],[0.4204,0.6695],[0.4227,0.6703],[0.4231,0.6701],[0.4208,0.6695],[0.3972,0.6677],[0.3778,0.6617],[0.3662,0.6594],[0.3602,0.6586],[0.3583,0.6586],[0.3574,0.6581],[0.3569,0.6578],[0.3565,0.6578],[0.3546,0.6578],[0.3542,0.6578],[0.3551,0.6578],[0.3593,0.6578],[0.4083,0.657],[0.4208,0.6591],[0.4176,0.6594],[0.4181,0.6591],[0.4181,0.6586],[0.4181,0.6586],[0.4167,0.6586],[0.4153,0.6586],[0.4171,0.6594]]}[versao];

  const folha1 = new T.PlaneGeometry(1, 1);
  function sprite(prop, ordem, o = {}) {
    const un = { ...comum, t: u0(vazia), a: u0(1), luz: u0(1), nevoa: u0(0), borrao: u0(0), cantos: u0(0), corte: u0(0), prop: u0(prop), cor: u0(new T.Vector3(.02, .06, .24)), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, u0(v)])) };
    const m = new T.Mesh(folha1, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: un, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }));
    m.renderOrder = ordem; m.frustumCulled = false; cena.add(m);
    return { m, u: un, prop, /* x, y e largura em meias alturas de tela, já corrigidos pela profundidade */
      poe(x, y, w, z = 0, giro = 0, a = 1) { const k = (D - z) / D; m.visible = a > .004; un.a.value = a; m.position.set(x * k, y * k, z); m.scale.set(w * k, w * k / this.prop, w * k); m.rotation.z = giro; return this; } };
  }
  const usa = (n, ...s) => pega(n, t => s.forEach(x => { x.u.t.value = t; x.prop = t.image.width / t.image.height; x.u.prop.value = x.prop; }));

  const folhas = [0, 1, 2, 3].map(() => sprite(.92, 8, { borrao: 3.6, luz: .55 }));
  const posters = Array.from({ length: 6 }, () => sprite(.8, 23, { cantos: .035 }));

  /* palavras gigantes, na mesma letra dos pôsteres */
  const palavra = (linhas, ordem, claro) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), s = 420, gap = -.045 * s; g.font = `300 ${s}px "Space Grotesk"`;
    const larg = l => [...l].reduce((w, x) => w + g.measureText(x).width + gap, 0), W = Math.max(...linhas.map(larg)) + 30, lh = s * .84;
    c.width = Math.ceil(W); c.height = Math.ceil(lh * linhas.length); const h = g; h.font = `300 ${s}px "Space Grotesk"`; h.textBaseline = 'alphabetic';
    linhas.forEach((l, i) => { const y = lh * i + s * .77, gr = h.createLinearGradient(0, y - s * .7, 0, y); (claro ? [[0, '#fff'], [.55, '#ffffffe0'], [1, '#ffffff30']] : [[0, '#f4f7ff'], [.5, '#c3d5ffc0'], [1, '#7fa2ff20']]).forEach(k => gr.addColorStop(...k)); h.fillStyle = gr; let x = (W - larg(l)) / 2; for (const q of l) { h.fillText(q, x, y); x += h.measureText(q).width + gap; } });
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; const sp = sprite(c.width / c.height, ordem); sp.u.t.value = t; return sp;
  };
  let pal = null;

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

  let alvo = 0, mx = 0, my = 0, x = 0, y = 0, acesa = 1, brilhoB = 0;
  const f = (a, b) => lim((s - a) / (b - a)), e = (a, b) => { const t = f(a, b); return t * t * (3 - 2 * t); };
  const janela = (a, b, c, d) => e(a, b) * (1 - e(c, d));
  const vaiTela = i => { const p = [17.2, 18, 18.7][i]; scrollTo({ top: p * U, behavior: 'smooth' }); };
  $('#luz').addEventListener('click', () => { acesa = acesa ? 0 : 1; $('#luz').setAttribute('aria-checked', !!acesa); $('#luz span').textContent = acesa ? 'Luz acesa' : 'Acender a luz'; });

  function mede() {
    const el = $('.palco'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const antes = s < 0 ? -1 : scrollY / U;
    L = w; A = h; asp = w / h; P = asp < .85; dpr = Math.min(devicePixelRatio, 1.5); r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
    H = $('.regua').clientHeight || h; topo = 1 - 2 * (H - 16 - ($('#chamada').offsetHeight || 270)) / h; U = Math.round(H * (P ? .8 : .78)); $('.trilho').style.height = FIM * U + 'px';
    comum.asp.value = asp; comum.tela.value.set(w * dpr, h * dpr);
    if (antes >= 0 && Math.abs(antes * U - scrollY) > 40 && L !== mede.l) scrollTo(0, antes * U); mede.l = L; guardado.clear();
  }

  function quadro(t, dt) {
    comum.tempo.value = t; const W = 2 * asp, bal = Math.sin(t * .8);
    let sup = -.35; if (s < 15) sup = mix(mix(-.35, .9, e(6.75, 7.75)), 2.6, e(8.8, 9.6)); else sup = mix(mix(2.6, 1.35, e(21, 22.7)), -.35, e(22.85, 23.9));
    comum.sup.value = sup; pele.visible = sup > -.1 && sup < 1.1;
    cam.position.x = x * .11; cam.position.y = -y * .07; cam.rotation.z = Math.sin(s * 1.4) * .006;
    const mx_ = x * .012, my_ = y * -.012;
    const fala = (p, larg, cx, cy, a, z = -.5) => { const w = Math.min(larg * W, (P ? .74 : 1.25) * p.prop * (p.max || 1)); p.poe(cx, cy, w, z, 0, a); };

    /* 1. o pavão olha para a pessoa; a rolagem entra no olho dele */
    if (s < 1.95) {
      const n = OLHO.length, j = (fPav.tempo * 25 / 3) % n, i = Math.floor(j) % n, k = j - Math.floor(j), A_ = OLHO[i], B_ = OLHO[(i + 1) % n], ex = mix(A_[0], B_[0], k), ey = mix(A_[1], B_[1], k), z = e(.15, 1.75), m = e(.15, 1.2);
      const raioO = versao === 'm' ? .0125 : .018; fPav.u.furo.value = s < 1.02 ? -1 : raioO * .8 + .16 * Math.pow(f(1.05, 1.85), 2.2) - raioO * .8 * (1 - e(1.02, 1.2));
      fPav.poe(1 - e(1.8, 1.93), { zoom: Math.exp(z * Math.log(13)), foco: [ex, ey], centro: [mix(ex, .5, m), mix(ey, versao === 'm' && P ? .5 + .5 * (1 - 1) : .5, m)], borra: .1 * janela(.5, 1, 1.5, 1.9), luz: 1 - .25 * e(1.1, 1.6), dx: mx_ * (1 - m), dy: my_ * (1 - m) });
    } else fPav.poe(0);
    fala(pal.vista, P ? .94 : .86, P ? 0 : -.05 * W * .3, P ? .5 : .54, 1 - e(.3, .8)); if (pal.vista.m.visible) pal.vista.m.scale.multiplyScalar(1 + e(.15, .9) * .5);

    /* 2. a morpho pousada; as folhas da frente passam e levam para o lago */
    const v2 = e(1.2, 2.7), s2 = e(3.8, 4.7);
    fForma.poe(s > 1 && s < 4.8 ? 1 : 0, { zoom: 1.5 - .5 * v2 + .02 * f(2.5, 3.9) + s2 * .8, foco: P ? [.52, .7] : [.45, .4], centro: P ? [.52, .7] : [.45, .4], borra: .12 * s2, dx: mx_, dy: my_ + (1 - v2) * .04 });
    fala(pal.forma, .93, 0, P ? .5 : .42, e(1.7, 2.3) * (1 - e(3.85, 4.25)));
    folhas.forEach((o, i) => { const l = i % 2 ? 1 : -1, c = i < 2 ? -1 : 1, z = f(3.7, 4.75), a = janela(3.65, 3.95, 4.5, 4.75); o.poe(l * (asp * mix(1.5, .1, z) + .2 - i * .1), c * mix(1, .25, z), mix(1.5, 4.2, z * z), .3, [2.2, -.9, .5, 3.6][i] + z * .5 * l, a); });

    /* 3. o martim-pescador espia, decola, e a água sobe */
    const desce = (sup + .35) * 2, lago = s < 15, voa = s > 6.15 && lago, ave = fFoco.v;
    if (lago && s > 3.9) { if (!voa && ave.currentTime >= 5.95) ave.currentTime = 0; if (voa && !quadro.v && ave.currentTime < 5.6) ave.currentTime = 5.7; if (!voa && ave.ended) { ave.currentTime = 0; } quadro.v = voa; }
    fFoco.poe(s > 4.1 && s < 8 ? e(4.2, 4.62) : 0, { zoom: 1.24 - .15 * e(4.2, 5.6), foco: P ? [.52, .7] : [.62, .5], dy: Math.min(desce * .06, .035), dx: mx_, corte: 1 });
    fala(pal.foco, P ? .92 : .8, P ? 0 : -.05 * asp, (P ? .5 : .36) + desce * .35, lago ? e(4.5, 5.1) : 0); pal.foco.u.corte.value = 1;

    /* 4. debaixo d'água: o cachalote e o mergulhador */
    const o4 = e(9.55, 10.5); fMundo.poe(s > 6.8 && s < 10.6 ? 1 - e(9.95, 10.5) : 0, { zoom: 1.25 - .2 * e(6.9, 8.8) + .2 * o4, foco: P ? [.45, .6] : [.2, .5], dx: mx_, dy: my_ - .09 * (1 - e(6.9, 8.4)) + o4 * .08, corte: sup < 1.4 ? -1 : 0, luz: 1 - .5 * o4 });
    fala(pal.mundo, P ? .94 : .8, P ? 0 : .1 * asp, (P ? -.02 : .3) + o4 * .9, janela(7.9, 8.5, 9.6, 10.05));

    /* 5. fundo do mar: a água-viva acende */
    brilhoB += (acesa - brilhoB) * Math.min(dt * 5, 1); const l5 = Math.max(e(10.6, 11.2) * brilhoB, 0), o5 = e(12.95, 13.8);
    fLuz.poe(s > 9.8 && s < 14 ? 1 : 0, { luz: mix(.22, 1.12, l5) * (1 - .3 * o5), zoom: 1.12 - .1 * e(9.9, 11.4), foco: P ? [.5, .7] : [.65, .55], dy: my_ - .2 * (1 - e(9.75, 10.9)) + .1 * o5, dx: mx_ });
    fala(pal.luz, P ? .9 : .52, P ? 0 : .37 * asp, P ? .02 : -.14, janela(10.3, 11, 12.7, 13.1) * mix(.14, 1, l5));
    fEnx.poe(s > 12.8 && s < 20 ? e(12.95, 13.8) : 0, { zoom: 1.35 - .3 * f(12.9, 20), dy: my_ + .05 * f(13, 20), dx: mx_, luz: .8 });

    /* 8. a jubarte perto da superfície */
    fSobe.poe(s > 18.9 && s < 24 ? e(19, 19.9) : 0, { zoom: 1.3 - .24 * f(19, 22.8), foco: [.55, .6], dy: my_ - .06 + .16 * f(19, 22.8), dx: mx_, luz: 1 });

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

    /* 9. a câmera sai da água e o pássaro passa por cima */
    fVoo.poe(s > 22.8 ? 1 : 0, { zoom: 1.35 - .33 * e(22.9, 24.6), foco: P ? [.5, .72] : [.6, .6], dx: mx_, dy: my_ + .12 * (1 - e(22.9, 24.3)), corte: s < 24 ? 1 : 0 });
    fala(pal.voo, P ? .92 : .74, 0, P ? .5 : .3, s > 22.8 ? e(23.7, 24.4) : 0);
    filmes.forEach(q => q.cuida());

    /* textos */
    CARTOES.forEach(({ el, t: [a, b, c, d, it], itens }) => { const en = e(a, b), sa = e(c, d); mostra(el, en * (1 - sa), (1 - en) * 60 - sa * 46); if (it) { let at = 0; it.forEach((q, i) => { if (s >= q) at = i; }); itens.forEach((li, i) => { li.classList.toggle('ja', i <= at); li.classList.toggle('vez', i === at); }); } });
    if (s > 19 && s < 24) { const q = mix(0, 4, f(19.7, 22.65)), g = Math.round(q) + Math.sign(q - Math.round(q)) * Math.pow(Math.abs(q - Math.round(q)) * 2, 2) / 2, en = janela(19.25, 19.6, 22.85, 23.1); passosEl.forEach((li, i) => { const d = i - g, l = Math.abs(d); mostra(li, en * lim(1.05 - l * (P ? 1.1 : d > 0 ? 1.15 : .72)), -d * A * (P ? .24 : .25)); }); } else passosEl.forEach(li => mostra(li, 0));
    zfone.style.display = s > 16.9 && s < 19.1 ? 'block' : 'none'; raiz.classList.toggle('abrindo', s < .35);
    const onde = s < 1.5 ? 0 : s < 4.4 ? 1 : s < 7.4 ? 2 : s < 10 ? 3 : s < 13.2 ? 4 : s < 19.3 ? 5 : s < 23.4 ? 6 : 7; if (onde !== quadro.o) { quadro.o = onde; pontosNav.forEach((n, i) => { n.toggleAttribute('data-aqui', i === onde); n.classList.toggle('foi', i < onde); }); }
    r.render(cena, cam);
  }

  const foto = f => pega('filme/' + f.nome + '-' + versao, t => { t.minFilter = T.LinearFilter; if (f.u.t.value === vazia) f.u.t.value = t; });
  const primeiro = [foto(fPav), document.fonts ? document.fonts.load('300 200px "Space Grotesk"', 'SEJAVISTAFOCRMUNDLZ') : 0];
  let antes = 0, lento = 0, visivel = true;
  const roda = agora => {
    if (!rodando) return; const dt = Math.min((agora - antes) / 1000, .06); lento = lento * .95 + (agora - antes) * .05; antes = agora;
    if (lento > 34 && dpr > 1 && roda.n++ > 90) { dpr = 1; r.setPixelRatio(1); r.setSize(L, A, false); comum.tela.value.set(L, A); }
    alvo = scrollY / U; s = s < 0 || Math.abs(alvo - s) > 6 ? alvo : s + (alvo - s) * (1 - Math.exp(-dt * 7.5)); x += (mx - x) * Math.min(dt * 4, 1); y += (my - y) * Math.min(dt * 4, 1);
    s = Math.min(s, FIM + 1); quadro(agora / 1000, dt); requestAnimationFrame(roda);
  }; roda.n = 0;
  const liga = () => { const on = visivel && !document.hidden; if (on && !rodando && pal) { rodando = true; antes = performance.now(); requestAnimationFrame(roda); } else if (!on) { rodando = false; filmes.forEach(q => q.v.pause()); } };
  Promise.all(primeiro).then(() => {
    pal = { vista: palavra(P ? ['SEJA', 'VISTA'] : ['SEJA VISTA'], 7), forma: palavra(['FORMA'], 2), foco: palavra(['FOCO'], 10), mundo: palavra(['MUNDO'], 13), luz: palavra(['LUZ'], 4), voo: palavra(['VOO'], 10, true) }; if (P) pal.vista.max = 1.02;
    const eraP = P; addEventListener('resize', () => { if (P !== eraP && !mede.t) { mede.t = 1; const n = palavra(P ? ['SEJA', 'VISTA'] : ['SEJA VISTA'], 7); pal.vista.m.visible = false; n.max = P ? 1.02 : 1; pal.vista = n; } });
    canvas.classList.add('pronto'); liga();
    return Promise.all([foto(fForma), usa('folha', ...folhas)]);
  }).then(() => Promise.all([fFoco, fMundo, fLuz].map(foto))).then(() => Promise.all([...[fEnx, fSobe, fVoo].map(foto), ...posters.map((p, i) => usa('poster-' + (i + 1), p))])).then(() => raiz.classList.add('carregou'));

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
