# Cerq Creative

Site da Cerq Creative: social media, marketing e design para redes sociais.

Publicado com GitHub Pages (branch `gh-pages`): https://cerqcreative-netizen.github.io/cerqcreative/

- `index.html`: textos, serviços e contatos.
- `assets/site.css`: cores, fontes e layout. `assets/js/site.js`: menu, profundidade das cenas, luz da água-viva e formulário.
- `src/viagem.js`: a viagem contínua (tudo em função da rolagem: pavão, floresta, mergulho, baleia, fundo do mar, pôsteres, celular, subida e voo). Sem WebGL2 ou com "reduzir movimento", o site mostra a versão parada, por partes.
- `src/cena.js`: celular em 3D e escolha entre viagem e versão parada (three.js 0.170). Depois de editar, gerar o arquivo usado pelo site:
  `npm i --no-save three@0.170 esbuild && npx esbuild src/cena.js --bundle --minify --format=iife --target=es2020 --outfile=assets/js/cena.js`
- `assets/img/`: visual da Série Natureza. `f-*` são os fundos, os bichos têm versão de celular (`-m`), `ave`, `tronco`, `folha` e `olho` são camadas da viagem e `poster-*` são os pôsteres originais. Martim-pescador, borboleta, baleia, pavão e fundos vêm de fotos grátis do Unsplash e do Pexels, tratadas em azul; água-viva e arara foram recortadas dos próprios pôsteres.
- `franca/`: site do cliente França. A `gh-pages` tem a versão mais nova dele: ao publicar o site da Cerq, não sobrescrever essa pasta.
