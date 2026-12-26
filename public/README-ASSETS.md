# Assets Públicos (`public/`)

Todos os arquivos colocados nesta pasta são servidos diretamente na raiz do GitHub Pages e **devem** ser referenciados no código usando `${import.meta.env.BASE_URL}caminho`.

## Estrutura Esperada

- `public/cv-gabriel-castro.pdf` — Currículo final em PDF de Gabriel Castro de Sousa (linkado pelo botão "Ver Currículo").
- `public/models/` — Modelos 3D otimizados em formato `.glb` (com compressão Draco/Meshopt quando aplicável):
  - `public/models/portable-penguin.glb` — Módulo #01 (Portable Penguin)
  - `public/models/auto-cut-pipeline.glb` — Módulo #02 (Pipeline de Corte Automático)
  - `public/models/smp-combat-system.glb` — Módulo #03 (Sistema Modular de Combate e Servidor SMP)
- `public/favicon.svg` — Ícone geométrico de bloco LEGO amarelo usado como favicon.

> **Regra de Git:** nunca commite arquivos `.blend`, `.blend1` ou `.glb` brutos/não otimizados. Mantenha os arquivos fonte do Blender em `assets-raw/` (já ignorado pelo `.gitignore`).
