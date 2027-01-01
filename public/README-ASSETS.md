# Assets Públicos (`public/`)

Todos os arquivos colocados nesta pasta são servidos diretamente na raiz do GitHub Pages e **devem** ser referenciados no código usando `${import.meta.env.BASE_URL}caminho`.

## Estrutura Esperada

- `public/cv-gabriel-castro.pdf` — Currículo final em PDF de Gabriel Castro de Sousa (linkado pelos botões de CV no idioma PT).
- `public/cv-gabriel-castro-en.pdf` — Versão em inglês do mesmo currículo (linkada no idioma EN).
- `public/models/` — Modelos 3D opcionais em formato `.glb`, otimizados com Draco e WebP.
  Veja a [convenção de nomes e ativação](models/README.md).
- `public/favicon.svg` — Ícone geométrico de bloco LEGO amarelo usado como favicon.

> **Regra de Git:** nunca commite arquivos `.blend`, `.blend1` ou `.glb` brutos/não otimizados. Mantenha os arquivos fonte do Blender em `assets-raw/` (já ignorado pelo `.gitignore`).
