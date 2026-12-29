# Cerq Creative

Site da Cerq Creative: social media, marketing e design para redes sociais.

Publicado com GitHub Pages (branch `gh-pages`): https://cerqcreative-netizen.github.io/cerqcreative/

- `index.html`: textos, serviços e contatos.
- `assets/site.css`: cores, fontes e layout. `assets/js/site.js`: menu, luz e formulário.
- `src/cena.js`: logo e celular em 3D (three.js 0.170). Depois de editar, gerar o arquivo usado pelo site:
  `npm i --no-save three@0.170 esbuild && npx esbuild src/cena.js --bundle --minify --format=iife --target=es2020 --outfile=assets/js/cena.js`
- `franca/`: site do cliente França. A `gh-pages` tem a versão mais nova dele: ao publicar o site da Cerq, não sobrescrever essa pasta.
