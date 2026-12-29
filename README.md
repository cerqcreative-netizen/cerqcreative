# Cerq Creative

Site da Cerq Creative: social media, marketing e design para redes sociais.

Publicado com GitHub Pages (branch `gh-pages`): https://cerqcreative-netizen.github.io/cerqcreative/

- `index.html`: textos, serviços e contatos.
- `assets/site.css`: cores, fontes e layout. `assets/js/site.js`: menu, profundidade das cenas, luz da água-viva e formulário.
- `src/viagem.js`: a viagem contínua (tudo em função da rolagem), com filmagens reais dos animais em tela cheia. Sem WebGL2 ou com "reduzir movimento", o site mostra a versão parada, por partes.
- `src/cena.js`: celular em 3D e escolha entre viagem e versão parada (three.js 0.170). Depois de editar, gerar o arquivo usado pelo site:
  `npm i --no-save three@0.170 esbuild && npx esbuild src/cena.js --bundle --minify --format=iife --target=es2020 --outfile=assets/js/cena.js`
- `assets/video/`: os oito filmes, em `-d` (computador, 16:9) e `-m` (celular, 9:16). Nos dois terços de cima do quadro vai a cena; no terço de baixo, o recorte do animal, para a palavra gigante passar atrás dele (`enxame` e `sobe` não têm recorte). `img/filme/` é o primeiro quadro de cada um e `img/cena/` são as imagens da versão parada.
- Origem das filmagens (Pexels, licença livre para uso comercial), pelo número do vídeo: pavão 7242899, borboleta morpho 19912516, martim-pescador 41846781, cachalote 36717426, águas-vivas 2558530 e 856882, jubarte 15546563, gaivota 3826855. A cor foi puxada para o azul da marca e o bater de asas da borboleta foi acentuado.
- `assets/img/poster-*`: os pôsteres originais da Série Natureza.
- `franca/`: site do cliente França. A `gh-pages` tem a versão mais nova dele: ao publicar o site da Cerq, não sobrescrever essa pasta.
