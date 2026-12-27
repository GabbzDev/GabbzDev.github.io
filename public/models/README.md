# Modelos 3D do portfólio

Exporte do Blender ou Mecabricks para `assets-raw/` e rode `npm run models:optimize`.
Ative os arquivos otimizados pelos caminhos relativos a `public/`:

- `models/minifig.glb` em `src/scene/models/registry.ts`. Exporte as Actions `Typing`, `Idle` e `Wave`.
- `models/hero-desk.glb` no mesmo registro. Exporte a mesa e a cadeira com a origem no chão da cena do Hero.
- `models/<project-id>.glb` em `src/data/projects.ts`, no `modelPath` do novo projeto. Use a base do módulo como origem.

Use nomes únicos com o prefixo `part_` nos nós que devem se separar na vista explodida.
