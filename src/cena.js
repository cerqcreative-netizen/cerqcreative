/* Celular em 3D. Depois de editar, gerar assets/js/cena.js (ver README). */
import * as T from 'three';
import { viagem } from './viagem.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AZUL = 0x1f4fff, CEU = 0x6fa8ff, FUNDO = 0x0a1f5c, GELO = 0xdce8ff;

/* estúdio: painéis de luz que aparecem refletidos no material */
function estudio(renderer) {
  const s = new T.Scene();
  s.background = new T.Color(0x0b1540);
  const painel = (cor, forca, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(forca), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  painel(0xffffff, 9, -4, 5, 4, 5, 2.4);
  painel(0xdce8ff, 5, 6, 1, 3, 1.4, 7);
  painel(0x1f4fff, 9, -6, -2, -2, 3, 7);
  painel(0x6fa8ff, 5, 2, -6, 2, 7, 2);
  painel(0xffffff, 3, 0, 1, 9, 7, 1);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture;
  g.dispose(); return t;
}

function palco(canvas, fov, dist) {
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = T.ACESFilmicToneMapping;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, 0.1, 60);
  cam.position.z = dist; cena.environment = estudio(r);
  const medir = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    r.render(cena, cam);
  };
  new ResizeObserver(medir).observe(canvas);
  /* só desenha enquanto está na tela */
  let visivel = false, id = 0, antes = 0, passo = () => {};
  const roda = t => { const dt = Math.min((t - antes) / 1000, 0.05); antes = t; passo(dt, t / 1000); r.render(cena, cam); id = visivel ? requestAnimationFrame(roda) : 0; };
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !id) { antes = performance.now(); id = requestAnimationFrame(roda); } }).observe(canvas);
  return { r, cena, cam, cada: f => { passo = f; } };
}

/* arrastar na horizontal gira; na vertical a página continua rolando */
function girar(canvas, aoTocar) {
  const g = { y: 0, vel: 0, preso: false, mx: 0, my: 0 };
  let x0 = 0, andou = 0;
  canvas.addEventListener('pointerdown', e => { g.preso = true; x0 = e.clientX; andou = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!g.preso) return;
    const d = e.clientX - x0; x0 = e.clientX; andou += Math.abs(d); g.y += d * 0.011; g.vel = d * 0.011 * 60;
  });
  const solta = e => { if (g.preso && andou < 6 && e.type === 'pointerup') aoTocar(); g.preso = false; };
  canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
  if (matchMedia('(hover: hover)').matches && !calmo)
    addEventListener('pointermove', e => { g.mx = e.clientX / innerWidth - 0.5; g.my = e.clientY / innerHeight - 0.5; }, { passive: true });
  return g;
}

function anel(raio, esp, abertura, prof) {
  const s = new T.Shape(), a = abertura;
  s.absarc(0, 0, raio + esp / 2, a, Math.PI * 2 - a, false);
  s.absarc(0, 0, raio - esp / 2, Math.PI * 2 - a, a, true);
  s.closePath();
  const b = esp * 0.13;
  return new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 6, curveSegments: 96 }).translate(0, 0, -prof / 2);
}

/* estrela de 4 pontas, gordinha no meio e fina nas pontas */
function brilho4(R, alt) {
  const k = R * 0.09, N = 32, A = 18, borda = [];
  const pt = [[0, R], [R, 0], [0, -R], [-R, 0]], ct = [[k, k], [k, -k], [-k, -k], [-k, k]];
  for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {
    const a = pt[q], b = ct[q], c = pt[(q + 1) % 4]; let t = 0.5, lo = 0, hi = 1;
    const f = j => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * b[j] + t * t * c[j];
    /* pontos em ângulos iguais: triângulo fino demais na ponta vira pontinho escuro */
    for (let n = 0; n < 24; n++) { t = (lo + hi) / 2; const dA = f(0) * a[0] + f(1) * a[1], dC = f(0) * c[0] + f(1) * c[1]; Math.atan2(dC, dA) < (i + 0.5) / N * Math.PI / 2 ? lo = t : hi = t; }
    borda.push([f(0), f(1)]);
  }
  const M = borda.length, v = [], ix = [];
  for (const lado of [1, -1]) {
    const ini = v.length / 3;
    for (let r = 0; r <= A; r++) { const s = Math.sin(r / A * Math.PI / 2); for (const [x, y] of borda) v.push(x * s, y * s, lado * alt * Math.cos(r / A * Math.PI / 2)); }
    for (let r = 0; r < A; r++) for (let i = 0; i < M; i++) {
      const p = ini + r * M + i, q = ini + r * M + (i + 1) % M, w = p + M, z = q + M;
      lado < 0 ? ix.push(p, w, q, q, w, z) : ix.push(p, q, w, q, z, w);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  g.computeVertexNormals();
  const n = g.attributes.normal; for (const [ini, lado] of [[0, 1], [M * (A + 1), -1]]) for (let i = 0; i < M; i++) n.setXYZ(ini + i, 0, 0, lado);
  return g;
}

function retangulo(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/* o aparelho em si, usado na viagem e na versão parada */
function aparelho(cena) {
  const g = new T.Group();
  const W = 2.06, H = 4.36, P = 0.2;
  const corpo = new T.Mesh(new T.ExtrudeGeometry(retangulo(W, H, 0.34), { depth: P, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 5, curveSegments: 24 }).translate(0, 0, -P / 2),
    new T.MeshPhysicalMaterial({ color: 0x3a5bd0, metalness: 0.95, roughness: 0.28 }));
  const vidro = new T.Mesh(new T.ShapeGeometry(retangulo(W - 0.07, H - 0.07, 0.31), 24), new T.MeshPhysicalMaterial({ color: 0x03081f, roughness: 0.1, clearcoat: 1 }));
  vidro.position.z = P / 2 + 0.052;
  const sw = W - 0.17, sh = H - 0.17, geo = new T.ShapeGeometry(retangulo(sw, sh, 0.26), 24), uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  const telaMat = new T.MeshBasicMaterial({ toneMapped: false }), tela = new T.Mesh(geo, telaMat); tela.position.z = P / 2 + 0.056;
  const ilha = new T.Mesh(new T.ShapeGeometry(retangulo(0.56, 0.15, 0.074), 16), new T.MeshBasicMaterial({ color: 0x000000 })); ilha.position.set(0, sh / 2 - 0.17, P / 2 + 0.06);
  const costas = new T.Mesh(vidro.geometry, new T.MeshPhysicalMaterial({ color: AZUL, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 })); costas.rotation.y = Math.PI; costas.position.z = -P / 2 - 0.052;
  g.add(corpo, vidro, tela, ilha, costas);
  const bloco = new T.Mesh(new T.ExtrudeGeometry(retangulo(0.86, 0.86, 0.22), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 }), new T.MeshPhysicalMaterial({ color: 0x1a3fd8, roughness: 0.25, clearcoat: 1 }));
  bloco.rotation.y = Math.PI; bloco.position.set(0.45, 1.6, -P / 2 - 0.05); g.add(bloco);
  [[0.24, 1.8], [0.24, 1.4], [0.66, 1.6]].forEach(([x, y]) => {
    const l = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.07, 40), new T.MeshPhysicalMaterial({ color: 0x050b24, roughness: 0.05, metalness: 0.4, clearcoat: 1 })); l.rotation.x = Math.PI / 2; l.position.set(x, y, -P / 2 - 0.14); g.add(l);
  });
  const mb = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1 }), marca = new T.Group(), v = 1 / 260;
  marca.add(new T.Mesh(anel(89 * v, 38 * v, 0.926, 0.012), mb), new T.Mesh(anel(44 * v, 15 * v, 0.93, 0.012), new T.MeshPhysicalMaterial({ color: 0x9aacff, roughness: 0.3 })));
  const est = new T.Mesh(brilho4(61 * v, 0.02), mb); est.position.x = 65 * v; marca.add(est);
  marca.rotation.y = Math.PI; marca.position.z = -P / 2 - 0.06; g.add(marca);
  const sol = new T.DirectionalLight(0xffffff, 1.4); sol.position.set(-3, 4, 6); cena.add(sol);

  const botoes = [...document.querySelectorAll('[data-tela]')], carr = new T.TextureLoader();
  const tex = botoes.map(b => { const t = carr.load(b.dataset.tela); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
  const o = { g, atual: 0, volta: 0 }; let trocou = true; telaMat.map = tex[0];
  o.escolhe = i => {
    if (i === o.atual) return;
    o.atual = i; o.volta = calmo ? 0 : Math.PI * 2; trocou = calmo; if (calmo) telaMat.map = tex[i];
    botoes.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    document.querySelectorAll('[data-legenda]').forEach((e, j) => { e.hidden = j !== i; });
  };
  o.anda = dt => { if (o.volta > 0) { o.volta = Math.max(0, o.volta - Math.max(o.volta * 3.4, 0.5) * dt); if (!trocou && o.volta < Math.PI) { telaMat.map = tex[o.atual]; trocou = true; } } };
  o.mostra = (i, dt) => { o.escolhe(i); o.anda(dt); };
  o.total = botoes.length; o.botoes = botoes;
  return o;
}

function celular3d(canvas) {
  const p = palco(canvas, 26, 10.7), o = aparelho(p.cena), g = o.g; p.cena.add(g); p.cena.environmentIntensity = 0.9;
  o.botoes.forEach((b, i) => b.addEventListener('click', () => o.escolhe(i)));
  const d = girar(canvas, () => o.escolhe((o.atual + 1) % o.total));
  p.cada((dt, t) => {
    o.anda(dt);
    if (!d.preso) { d.y += d.vel * dt; d.vel *= Math.exp(-2.4 * dt); const alvo = Math.round(d.y / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(d.vel) < 0.8) d.y += (alvo - d.y) * Math.min(dt * 1.6, 1); }
    const s = calmo ? 0 : 1;
    g.rotation.set(0.05 + d.my * 0.15, -0.38 + d.y - o.volta + d.mx * 0.35 + Math.sin(t * 0.5) * 0.08 * s, 0.06);
    g.position.y = Math.sin(t * 0.8) * 0.05 * s;
  });
}

/* com WebGL e sem pedido de menos movimento, o site vira viagem; senão, fica a página por partes */
const temGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
if (!calmo && temGL()) {
  viagem((r, cena) => { cena.environment = estudio(r); cena.environmentIntensity = 0.9; return aparelho(cena); });
} else {
  const c = document.getElementById('celular3d'), cubo = c.closest('.cubo');
  try { celular3d(c); } catch (e) {
    const bs = [...document.querySelectorAll('[data-tela]')]; cubo.classList.add('sem3d');
    /* sem 3D, os botões trocam a imagem parada */
    bs.forEach((b, i) => b.addEventListener('click', () => { cubo.querySelector('.reserva').src = b.dataset.tela; bs.forEach((o, j) => o.setAttribute('aria-pressed', j === i)); document.querySelectorAll('[data-legenda]').forEach((e, j) => { e.hidden = j !== i; }); }));
  }
}
