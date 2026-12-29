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

/* luz da abertura */
const luz = $('#luz');
luz.addEventListener('click', () => {
  const on = luz.getAttribute('aria-checked') !== 'true';
  luz.setAttribute('aria-checked', on);
  $('.hero').classList.toggle('dia-on', on);
  dispatchEvent(new CustomEvent('cerq:luz', { detail: on }));
});

/* desenhos dos serviços */
const mes = { 1: 'a', 3: 'b', 4: 'c', 7: 'c', 9: 'a', 11: 'b', 12: 'c', 15: 'b', 17: 'a', 19: 'c', 22: 'c', 23: 'a', 25: 'b', 27: 'c' };
$('#mes').innerHTML = Array.from({ length: 28 }, (_, i) => `<i class="${mes[i] || ''}"></i>`).join('');
$('#onda').setAttribute('d', Array.from({ length: 60 }, (_, i) => { const h = 8 + 38 * Math.abs(Math.sin(i * 0.9) * Math.sin(i * 0.23 + 1)); return `M${34 + i * 9} ${265 - h}v${h * 2}`; }).join(''));

/* um serviço aberto por vez, também em navegador antigo */
const itens = [...document.querySelectorAll('details')];
itens.forEach(d => d.addEventListener('toggle', () => { if (d.open) itens.forEach(o => { if (o !== d) o.open = false; }); }));

/* o botão flutuante some onde já existe outro botão de WhatsApp */
const vendo = new Set();
const olho = new IntersectionObserver(es => { es.forEach(e => vendo[e.isIntersecting ? 'add' : 'delete'](e.target)); $('.flutua').classList.toggle('some', vendo.size > 0); });
[$('.acoes'), $('#form')].forEach(e => olho.observe(e));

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
