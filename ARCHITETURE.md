# GABBZ.DEV — Portfólio 3D Interativo (Scrollytelling LEGO)

## 1. Visão Geral e Identidade
- **Autor:** Gabriel Castro de Sousa (`GabbzDev`)
- **Marca:** `GABBZ.DEV` + ícone geométrico minimalista de bloco LEGO
- **Hospedagem:** GitHub Pages (`https://gabbzdev.github.io`, repositório `GabbzDev.github.io`)
- **Direção Visual:** Fundo branco limpo (`#FFFFFF` / `#F8FAFC`), tipografia grafite (`#111827` e `#4B5563`), respiro visual amplo, eixo central forte e cards brancos com bordas sutis (`#E5E7EB`) e sombras macias.
- **Paleta LEGO (uso restrito e intencional):**
  - Amarelo (CTAs, destaques, camada Linguagens): `#F5C518` (hover `#E0B000`)
  - Vermelho (camada Web & Dados / detalhes 3D): `#D92B2B`
  - Azul (camada Sistemas & Infra / detalhes 3D): `#1E64C8`
  - Verde (camada 3D, Games & Design / detalhes 3D): `#1F9D55`
  - Cinza Baseplate: `#9CA3AF` / `#D1D5DB`

## 2. Stack e Regras Técnicas
- **Core:** Vite (versão estável compatível com o Node local) + React + TypeScript
- **3D:** Three.js + `@react-three/fiber` + `@react-three/drei` (um único `<Canvas>` persistente)
- **Scroll:** GSAP (`ScrollTrigger`) + Lenis (rolagem suave)
- **Estado 3D ↔ UI:** Zustand (`src/store/usePortfolioStore.ts`). Dentro de `useFrame`, ler estado de forma transiente via `usePortfolioStore.getState()` para evitar re-renders do React por frame.
- **UI:** Tailwind CSS + Framer Motion + Lucide React
- **GitHub Pages Discipline:** Todo asset em `public/` (PDF, `.glb`, HDRI) deve usar `${import.meta.env.BASE_URL}caminho`.
- **Git Discipline:** Nunca commitar arquivos `.blend` ou `.glb` não otimizados (`assets-raw/` sempre no `.gitignore`). Commits pequenos e atômicos seguindo Conventional Commits (`feat:`, `fix:`, `chore:`, `ci:`, `style:`).

## 3. Estrutura de Pastas e Fronteiras
```text
src/
├── data/
│   ├── profile.ts        # Bio, contatos, links, formação, idiomas
│   ├── stack.ts          # 4 camadas da torre de stack
│   ├── projects.ts       # Módulos 3D + gridSlot, focusOffset, explodeVector
│   └── experience.ts     # Linha do tempo (UNDB, LASETE, Kodland)
├── store/
│   └── usePortfolioStore.ts
├── scene/                # FRONTEND 3D APENAS (R3F / Three.js)
│   ├── StageCanvas.tsx
│   ├── CameraRig.tsx
│   ├── kit/              # Peças (bricks, plates, tiles, slopes...) e montagem
│   ├── motion/           # Molas, encaixe e coreografia
│   ├── primitives/
│   ├── sections/
│   │   ├── HeroScene.tsx
│   │   ├── StackTowerScene.tsx
│   │   ├── ProjectHubScene.tsx
│   │   └── TimelineScene.tsx
│   └── models/           # Reservado para componentes gerados via gltfjsx
├── components/           # UI / HUD HTML APENAS
│   ├── layout/
│   │   ├── FixedHeader.tsx
│   │   └── LegoButton.tsx
│   └── sections/
│       ├── Step01Hero.tsx
│       ├── Step02Stack.tsx
│       ├── Step03Projects.tsx
│       └── Step04ExperienceContact.tsx
└── styles/
    └── index.css
```

## 4. Contrato de Estado (`usePortfolioStore.ts`)
- `scrollProgress: number` (`0` a `1`, contínuo)
- `activeStep: 1 | 2 | 3 | 4`
- `selectedProjectId: string | null` (`null` = visão completa da construção)
- `isExploded: boolean` (ativa vista explodida nos eixos X/Y/Z)
- `isOrbitEnabled: boolean` (habilita arrastar 360° no palco atual)
- `cameraResetTick: number` (incrementar dispara interpolação suave de volta à câmera padrão)

## 5. Conteúdo Real das 4 Seções

### Passo 01 / 04 — Início (Hero Interativo)
- Badge: `PORTFÓLIO 3D INTERATIVO • ENGENHARIA DE SOFTWARE`
- Título: `CONSTRUINDO SOFTWARE, BLOCO POR BLOCO.`
- Subtítulo: `Gabriel Castro de Sousa • Desenvolvedor de Software`
- Chamada: `Desenvolvimento web, sistemas Linux, automação e ambientes 3D aplicados a projetos reais. Role a página para explorar minha stack e meus projetos.`
- Controles 3D: `Orbit 360°`, `Reset Camera`, `Explodir Peças`
- CTAs: `Explorar Construção` (amarelo com pinos LEGO) e `Ver Currículo` (secundário)

### Passo 02 / 04 — Sobre Mim & Stack (Meus Blocos de Construção)
- Torre de 4 blocos (de cima para baixo):
  1. **Amarelo — Linguagens:** Python, Java, C#, JavaScript, TypeScript, Lua, SQL, Shell Script
  2. **Vermelho — Web & Dados:** React, Node.js, APIs REST, HTML5, CSS3, MySQL, PostgreSQL
  3. **Azul — Sistemas & Infra:** Linux, Docker, Git, GitHub
  4. **Verde — 3D, Games & Design:** Unity, Roblox Studio, Blender, Figma
- Card esquerdo (`O CONSTRUTOR`): Estudante de Engenharia de Software na UNDB (previsão de conclusão em 07/2027), com perfil generalista e vivência prática em software, interfaces web, automação, ambientes Linux, realidade virtual e ensino de programação.
- Card direito (`BASE & IDIOMAS`):
  - Formação: Bacharelado em Engenharia de Software (UNDB, 2023–2027)
  - Cursos: CS50 (Harvard / edX) e Cibersegurança (TryHackMe)
  - Idiomas: Português (Nativo), Inglês (Fluente), Espanhol (Avançado)

### Passo 03 / 04 — Projetos em Destaque (A Construção Modular)
Todos os projetos são módulos encaixáveis em uma única construção central sobre baseplate giratória:
1. **`portable-penguin` — Módulo #01: Portable Penguin (SO Linux Portátil em USB)**
   - Papel: Bloco de Fundação / Núcleo de Sistema (base estrutural)
   - Stack: `Fedora`, `Shell Script`, `Btrfs`, `LUKS2`
   - Resumo: Ambiente Linux Fedora bootável em USB com criptografia LUKS2, overlay em RAM, persistência em Btrfs e scripts Shell para provisionamento automático.
2. **`auto-cut-pipeline` — Módulo #02: Pipeline de Corte Automático de Áudio e Vídeo**
   - Papel: Bloco de Estúdio / Ala de Automação (acima da base)
   - Stack: `Python`, `Automação`, `DaVinci Resolve`
   - Resumo: Ferramenta em Python que detecta silêncios e takes repetidos em vídeos/áudios (MP4, MOV) e automatiza a decupagem bruta integrada ao DaVinci Resolve.
3. **`smp-combat-system` — Módulo #03: Sistema Modular de Combate e Servidor SMP**
   - Papel: Bloco de Arena / Módulo de Simulação (ala conectada à torre)
   - Stack: `Java`, `Minecraft Forge 1.20.1`, `Server-sided`, `Arquitetura Modular`
   - Resumo: Ampla arquitetura server-sided (Minecraft Forge 1.20.1) para multiplayer, com sistemas modulares próprios, sistema de itens customizado, efeitos visuais, mecânicas de combate e controle de estado.
4. **`expansion-slot` — Slot #04+: Espaço de Expansão (Projetos Futuros)**
   - Papel: Pinos Livres / Canteiro de Obras translúcido na estrutura
   - Status: `Em breve` — novos módulos se acoplam aqui conforme publicados.

### Passo 04 / 04 — Experiência & Contato (Manual de Montagem Final)
- Timeline vertical central (esquerda/direita alternados):
  1. `07/2023 – 03/2025` — **Desenvolvedor @ Software House, UNDB:** Aplicações interativas em realidade virtual (Unity, C#, Blender), participação na construção do campus universitário interativo da UNDB em RV e interfaces web (HTML5, CSS3, JS, Git).
  2. `05/2025 – 04/2026` — **Diretor de Projetos @ LASETE (Liga Acadêmica de Segurança):** Coordenação de escopos, cronogramas e entregas, organização de iniciativas de cibersegurança/hacking ético e ministração de oficinas técnicas.
  3. `02/2026 – Atual` — **Professor de Programação em Lua @ Kodland (Remoto):** Aulas online de programação e criação de jogos no Roblox Studio (lógica, estruturas de dados, POO, cliente-servidor em Lua), revisão de código e apoio em depuração.
- Contato:
  - E-mail: `gabrielgcs.dev@gmail.com`
  - LinkedIn: `https://linkedin.com/in/gabriel-castro-de-sousa-b47896268`
  - GitHub: `https://github.com/GabbzDev`
  - WhatsApp/Telefone: `(98) 98811-7133`
  - Localização/Status: `São Luís, MA • Disponível para oportunidades (Remoto / Híbrido / Presencial)`
