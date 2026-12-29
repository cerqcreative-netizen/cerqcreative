/* Contato: ao mudar o número aqui, trocar também nos links do index.html */
const WHATS = '5571997379082';
const $ = s => document.querySelector(s);

/* menu do celular */
const abre = $('.abre'), menu = $('#menu');
const mexeMenu = on => { menu.classList.toggle('on', on); abre.setAttribute('aria-expanded', on); abre.setAttribute('aria-label', on ? 'Fechar menu' : 'Abrir menu'); };
abre.addEventListener('click', () => mexeMenu(!menu.classList.contains('on')));
menu.addEventListener('click', e => { if (e.target.closest('a')) mexeMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('on')) { mexeMenu(false); abre.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.topo')) mexeMenu(false); });

/* profundidade: fundo, palavra e bicho andam em velocidades diferentes */
const viaja = document.documentElement.classList.contains('viaja'), calmo = viaja || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calmo) {
  const perto = new Set(); let mx = 0, my = 0, x = 0, y = 0, id = 0;
  const pinta = () => {
    x += (mx - x) * 0.09; y += (my - y) * 0.09;
    const caixas = [...perto].map(c => [c, c.getBoundingClientRect()]);
    caixas.forEach(([c, r]) => {
      const p = (r.top + Math.min(r.height, innerHeight) / 2) / innerHeight - 0.5;
      c.style.setProperty('--p', Math.max(-1.2, Math.min(1.2, p)).toFixed(4)); c.style.setProperty('--x', x.toFixed(4)); c.style.setProperty('--y', y.toFixed(4));
    });
    id = Math.abs(mx - x) + Math.abs(my - y) > 0.002 ? requestAnimationFrame(pinta) : 0;
  };
  const pede = () => { if (!id) id = requestAnimationFrame(pinta); };
  const olha = new IntersectionObserver(es => { es.forEach(e => { perto[e.isIntersecting ? 'add' : 'delete'](e.target); e.target.classList.toggle('viva', e.isIntersecting); }); pede(); }, { rootMargin: '10%' });
  document.querySelectorAll('[data-cena]').forEach(c => olha.observe(c));
  addEventListener('scroll', pede, { passive: true }); addEventListener('resize', pede);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; pede(); }, { passive: true });
}

/* a água-viva acende quando a cena chega; tocar nela (ou no botão) apaga e acende */
const mar = $('#luz-cena'), luz = $('#luz'), agua = mar.querySelector('.bicho');
const acende = on => { mar.classList.toggle('apagada', !on); luz.setAttribute('aria-checked', on); luz.querySelector('span').textContent = on ? 'Luz acesa' : 'Acender a luz'; };
if (!calmo) {
  acende(false);
  const ve = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ve.disconnect(); setTimeout(acende, 500, true); } }, { threshold: 0.5 }); ve.observe(agua);
}
if (!viaja) [luz, agua].forEach(e => e.addEventListener('click', () => acende(mar.classList.contains('apagada'))));

/* o botão flutuante some onde já existe outro botão de WhatsApp */
const vendo = new Set();
const olho = new IntersectionObserver(es => { es.forEach(e => vendo[e.isIntersecting ? 'add' : 'delete'](e.target)); $('.flutua').classList.toggle('some', vendo.size > 0); });
(viaja ? [$('#form')] : [$('#chamada'), $('#form')]).forEach(e => olho.observe(e));

/* formulário: leva direto para a conversa */
const enviar = $('#enviar'), nome = $('#nome'), erro = $('#erro');
const monta = () => {
  const v = id => $('#' + id).value.trim();
  let t = `Oi, Cerq! Sou ${v('nome')}`;
  if (v('empresa')) t += `, da empresa ${v('empresa')}`;
  t += `. Preciso de: ${v('servico')}.`;
  if (v('msg')) t += `\n${v('msg')}`;
  enviar.href = `https://wa.me/${WHATS}?text=${encodeURIComponent(t)}`;
};
enviar.addEventListener('click', e => {
  if (!nome.value.trim()) { e.preventDefault(); nome.setAttribute('aria-invalid', 'true'); erro.textContent = 'Escreva o seu nome para a gente saber com quem está falando.'; nome.focus(); return; }
  monta();
});
nome.addEventListener('input', () => { nome.removeAttribute('aria-invalid'); erro.textContent = ''; });
$('#form').addEventListener('submit', e => { e.preventDefault(); enviar.click(); });
