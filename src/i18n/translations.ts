import type { CourseEntry, EducationEntry, LanguageSkill } from '../data/profile';
import type { Project, ProjectId } from '../data/projects';
import type { StackLayerId } from '../data/stack';
import type { SectionAnchor } from '../hooks/useScrollSync';
import type { Locale } from './detectLocale';

export interface LocalizedStackLayer {
  title: string;
  items: string[];
}

export interface LocalizedProjectCopy {
  title: string;
  role: string;
  stack: string[];
  summary: string;
  highlights: string[];
  /** Architecture and technical pillars, one short fact each. */
  metrics: { label: string; value: string }[];
}

export interface LocalizedExperienceCopy {
  period: string;
  role: string;
  organization: string;
  location?: string;
  summary: string;
}

export interface PortfolioTranslations {
  meta: {
    title: string;
    description: string;
  };
  header: {
    nav: Record<SectionAnchor, string>;
    mainNavAria: string;
    mobileNavAria: string;
    openMenuAria: string;
    closeMenuAria: string;
    downloadCv: string;
    /** Accessible names of the CV links: they state the language of the file. */
    downloadCvAria: string;
    viewCvAria: string;
    languageSwitchAria: string;
  };
  common: {
    loading3d: string;
    webglFallback: string;
    controls: {
      orbit: string;
      reset: string;
      explode: string;
      explodeBuild: string;
      fullView: string;
      focusBlock: string;
    };
    toolbar: {
      heroLabel: string;
      stackLabel: string;
      projectsLabel: string;
      timelineLabel: string;
      hint: string;
    };
  };
  footer: {
    navAria: string;
    rights: string;
    builtWith: string;
    backToTop: string;
  };
  step1: {
    badge: string;
    availability: string;
    title: string;
    subtitle: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
  };
  step2: {
    title: string;
    aboutCardTitle: string;
    bio: string;
    baseCardTitle: string;
    education: Omit<EducationEntry, 'expectedGraduation'>;
    courses: CourseEntry[];
    languages: LanguageSkill[];
    stackLayers: Record<StackLayerId, LocalizedStackLayer>;
  };
  step3: {
    title: string;
    specsTitle: string;
    pillarsTitle: string;
    defaultRole: string;
    defaultHighlights: string[];
    structureTitle: string;
    defaultTitle: string;
    defaultSummary: string;
    status: Record<Project['status'], string>;
    privateBadge: string;
    openSlotBadge: string;
    viewCode: string;
    viewDemo: string;
    requestDetails: string;
    focusBlock: string;
    /** `{title}` is replaced with the project title. */
    mediaAlt: string;
    /** Texts referenced by `media.altKey` and `media.captionKey` in data/projects.ts. */
    mediaText: Record<string, string>;
    projects: Record<ProjectId | 'expansion-slot', LocalizedProjectCopy>;
  };
  step4: {
    title: string;
    timelineTitle: string;
    technologiesLabel: string;
    /** Only the tags that differ from the names in data/experience.ts. */
    technologyLabels: Record<string, string>;
    experiences: Record<'undb-software-house' | 'lasete' | 'kodland', LocalizedExperienceCopy>;
    contactPlacardTitle: string;
    contact: {
      title: string;
      subtitle: string;
      emailLabel: string;
      emailPlaceholder: string;
      messageLabel: string;
      messagePlaceholder: string;
      emptyMessageValidity: string;
      mailtoSubject: string;
      mailtoReplyPrefix: string;
      submitIdle: string;
      submitSending: string;
      downloadFullCv: string;
      downloadFullCvAria: string;
      sentFeedback: string;
      fallbackFeedback: string;
      fallbackLink: string;
      otherChannelsAria: string;
      emailChannel: string;
      availabilityLine: string;
    };
  };
}

export const TRANSLATIONS: Record<Locale, PortfolioTranslations> = {
  pt: {
    meta: {
      title: 'GABBZ.DEV — Gabriel Castro | Portfólio 3D Interativo',
      description:
        'Portfólio 3D interativo de Gabriel Castro de Sousa (GabbzDev) — Engenharia de Software, sistemas Linux, web, automação e mundos 3D.',
    },
    header: {
      nav: {
        inicio: 'Início',
        sobre: 'Sobre & Stack',
        projetos: 'Projetos',
        experiencia: 'Experiência',
        contato: 'Contato',
      },
      mainNavAria: 'Navegação principal',
      mobileNavAria: 'Navegação mobile',
      openMenuAria: 'Abrir menu',
      closeMenuAria: 'Fechar menu',
      downloadCv: 'Baixar CV (PDF)',
      downloadCvAria: 'Baixar CV (PDF) em português',
      viewCvAria: 'Ver Currículo em português (PDF, abre em nova aba)',
      languageSwitchAria: 'Alternar idioma entre Português e Inglês',
    },
    common: {
      loading3d: 'Carregando visualização 3D…',
      webglFallback: 'Visualização 3D indisponível neste navegador.',
      controls: {
        orbit: 'Orbit 360°',
        reset: 'Reset Camera',
        explode: 'Explodir Peças',
        explodeBuild: 'Explodir Construção',
        fullView: 'Visão Completa',
        focusBlock: 'Focar Bloco',
      },
      toolbar: {
        heroLabel: 'Controles 3D da apresentação',
        stackLabel: 'Controles 3D da torre de tecnologias',
        projectsLabel: 'Controles 3D dos projetos',
        timelineLabel: 'Controles 3D da trajetória',
        hint: 'Ative o Orbit 360° para girar a cena.',
      },
    },
    footer: {
      navAria: 'Links do rodapé',
      rights: 'Todos os direitos reservados.',
      builtWith: 'Feito com React, TypeScript, Three.js e Vite.',
      backToTop: 'Voltar ao topo',
    },
    step1: {
      badge: 'PORTFÓLIO 3D INTERATIVO • ENGENHARIA DE SOFTWARE',
      availability: 'Disponível para oportunidades • Remoto / Híbrido / Presencial',
      title: 'CONSTRUINDO SOFTWARE, BLOCO POR BLOCO.',
      subtitle: 'Gabriel Castro de Sousa • Desenvolvedor de Software',
      description:
        'Desenvolvimento web, sistemas Linux, automação e ambientes 3D aplicados a projetos reais. Role a página para explorar minha stack e meus projetos.',
      primaryCta: 'Explorar Construção',
      secondaryCta: 'Ver Currículo',
    },
    step2: {
      title: 'MEUS BLOCOS DE CONSTRUÇÃO',
      aboutCardTitle: 'O CONSTRUTOR',
      bio: 'Estudante de Engenharia de Software na UNDB (previsão de conclusão em 07/2027), com perfil generalista e vivência prática em software, interfaces web, automação, ambientes Linux, realidade virtual e ensino de programação.',
      baseCardTitle: 'BASE & IDIOMAS',
      education: {
        degree: 'Bacharelado em Engenharia de Software',
        institution: 'UNDB',
        period: '2023–2027',
      },
      courses: [
        { name: 'CS50', provider: 'Harvard / edX' },
        { name: 'Cibersegurança', provider: 'TryHackMe' },
      ],
      languages: [
        { name: 'Português', level: 'Nativo' },
        { name: 'Inglês', level: 'Fluente' },
        { name: 'Espanhol', level: 'Avançado' },
      ],
      stackLayers: {
        languages: {
          title: 'Linguagens',
          items: ['Python', 'Java', 'C#', 'JavaScript', 'TypeScript', 'Lua', 'SQL', 'Shell Script'],
        },
        'web-data': {
          title: 'Web & Dados',
          items: ['React', 'Node.js', 'APIs REST', 'HTML5', 'CSS3', 'MySQL', 'PostgreSQL'],
        },
        'systems-infra': {
          title: 'Sistemas & Infra',
          items: ['Linux', 'Docker', 'Git', 'GitHub'],
        },
        '3d-games-design': {
          title: '3D, Games & Design',
          items: ['Unity', 'Roblox Studio', 'Blender', 'Figma'],
        },
      },
    },
    step3: {
      title: 'PROJETOS EM DESTAQUE',
      specsTitle: 'DECISÕES TÉCNICAS',
      pillarsTitle: 'ARQUITETURA & PILARES',
      defaultRole: 'Base modular de projetos',
      defaultHighlights: [
        'Sistemas Linux, automação audiovisual e backend multiplayer encaixados na mesma base.',
        'A base mantém um encaixe livre para futuros projetos.',
      ],
      structureTitle: 'ESTRUTURA COMPLETA',
      defaultTitle: 'A construção completa',
      defaultSummary:
        'Escolha um módulo para conhecer o projeto, suas tecnologias e as decisões técnicas por trás dele.',
      status: { featured: 'Destaque', evolving: 'Em Evolução' },
      privateBadge: 'Código Privado • Estudo de Caso',
      openSlotBadge: 'Encaixe livre',
      viewCode: 'Ver Repositório',
      viewDemo: 'Ver Demo',
      requestDetails: 'Solicitar detalhes técnicos',
      focusBlock: 'Focar Bloco',
      mediaAlt: 'Captura de tela do projeto {title}',
      mediaText: {},
      projects: {
        'portable-penguin': {
          title: 'Portable Penguin',
          role: 'Workstation Linux Portátil • Engenharia de Sistemas',
          stack: ['Fedora', 'Dracut / OverlayFS', 'LUKS2 & SELinux', 'Btrfs', 'KDE Wayland', 'Shell Script', 'Python', 'CI / Bats'],
          summary:
            'Workstation dev completa (Fedora + KDE Wayland) rodando em RAM via USB 2.0, preparada para GPUs NVIDIA e AMD com segurança endurecida e ricing modular.',
          highlights: [
            'Supera o gargalo de distros live e USB lento rodando o desktop completo em RAM via módulo dracut próprio (95ramoverlay) fail-closed.',
            'Preparada para arquiteturas NVIDIA e AMD sob KDE Wayland, contornando instabilidades comuns de interfaces Linux com placas NVIDIA.',
            'Visual modular com fonte única de paletas (theme.conf) e gerador determinístico em Python para temas, SVGs e layouts, permitindo ricing individual por usuário.',
            'Persistência defensiva em Btrfs com backups GPG criptografados, guardas anti-corrupção, CLI unificada (penguin), 66 testes Bats e CI (ShellCheck, Ruff, Gitleaks).',
          ],
          metrics: [
            { label: 'Execução & Boot', value: 'RAM OverlayFS (Dracut fail-closed)' },
            { label: 'Hardware & GPU', value: 'Arquiteturas NVIDIA e AMD (Wayland)' },
            { label: 'Ricing Modular', value: 'theme.conf + gerador Python de temas/SVGs' },
            { label: 'Segurança & CI', value: 'LUKS2, SELinux, GPG, 66 testes Bats' },
          ],
        },
        'auto-cut-pipeline': {
          title: 'Pipeline de Corte Automático',
          role: 'Automação de áudio e vídeo',
          stack: ['Python', 'Automação', 'DaVinci Resolve'],
          summary:
            'Ferramenta em Python que detecta silêncios e takes repetidos em vídeo e áudio e automatiza a decupagem bruta, integrada ao DaVinci Resolve. Ativo e em refinamento.',
          highlights: [
            'Detecção automática de trechos silenciosos e takes repetidos em MP4/MOV',
            'Geração de timeline pronta para edição no DaVinci Resolve',
            'Automatiza a decupagem bruta, etapa repetitiva da edição manual',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Pipeline de decupagem' },
            { label: 'Formatos', value: 'MP4 / MOV' },
            { label: 'Integração', value: 'DaVinci Resolve' },
          ],
        },
        'smp-combat-system': {
          title: 'Sistema Modular SMP',
          role: 'Arquitetura server-sided profissional',
          stack: ['Java', 'Minecraft Forge 1.20.1', 'Server-sided', 'Sistemas Modulares', 'Sistema de Itens', 'Efeitos Visuais'],
          summary:
            'Ampla arquitetura server-sided em Java + Minecraft Forge 1.20.1 para ambiente multiplayer, com sistemas modulares próprios, sistema de itens customizado e efeitos visuais integrados.',
          highlights: [
            'Lógica autoritativa no servidor: ações do cliente são validadas antes de alterar o estado',
            'Sistemas modulares próprios, com responsabilidades separadas para evoluir de forma independente',
            'Sistema de itens customizado integrado à arquitetura',
            'Efeitos visuais integrados, com a camada visual separada da lógica do servidor',
            'Integridade de estado e performance de tick consideradas desde o desenho dos módulos',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Server-sided ampla e modular' },
            { label: 'Plataforma', value: 'Java + Forge 1.20.1' },
            { label: 'Estado', value: 'Validado no servidor' },
            { label: 'Subsistemas', value: 'Módulos, itens e efeitos visuais' },
          ],
        },
        'expansion-slot': {
          title: 'Espaço de Expansão',
          role: 'Reservado para futuros projetos',
          stack: [],
          summary:
            'Pinos livres na base: novos módulos se encaixam aqui conforme são publicados.',
          highlights: [
            'Arquitetura modular pronta para novos projetos e experimentos 3D',
            'Encaixe direto na construção central, sem alterar os módulos existentes',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Encaixe modular na base' },
            { label: 'Status', value: 'Em breve' },
          ],
        },
      },
    },
    step4: {
      title: 'VAMOS CONSTRUIR ALGO INCRÍVEL?',
      timelineTitle: 'MANUAL DE INSTRUÇÕES',
      technologiesLabel: 'Tecnologias e competências',
      technologyLabels: {},
      experiences: {
        'undb-software-house': {
          period: '07/2023 – 03/2025',
          role: 'Desenvolvedor',
          organization: 'Software House, UNDB',
          summary:
            'Aplicações interativas em realidade virtual (Unity, C#, Blender), participação na construção do campus universitário interativo da UNDB em RV e interfaces web (HTML5, CSS3, JS, Git).',
        },
        lasete: {
          period: '05/2025 – 04/2026',
          role: 'Diretor de Projetos',
          organization: 'LASETE (Liga Acadêmica de Segurança)',
          summary:
            'Coordenação de escopos, cronogramas e entregas, organização de iniciativas de cibersegurança/hacking ético e ministração de oficinas técnicas.',
        },
        kodland: {
          period: '02/2026 – Atual',
          role: 'Professor de Programação em Lua',
          organization: 'Kodland',
          location: 'Remoto',
          summary:
            'Aulas online de programação e criação de jogos no Roblox Studio (lógica, estruturas de dados, POO, cliente-servidor em Lua), revisão de código e apoio em depuração.',
        },
      },
      contactPlacardTitle: 'Contato',
      contact: {
        title: 'Entre em contato',
        subtitle: 'Conte o que você quer construir e deixe seu e-mail para resposta.',
        emailLabel: 'Seu e-mail',
        emailPlaceholder: 'voce@exemplo.com',
        messageLabel: 'Proposta ou mensagem',
        messagePlaceholder: 'Como podemos trabalhar juntos?',
        emptyMessageValidity: 'Escreva uma mensagem para continuar.',
        mailtoSubject: 'Proposta pelo portfólio GABBZ.DEV',
        mailtoReplyPrefix: 'E-mail para resposta: ',
        submitIdle: 'Enviar Mensagem (Conectar Peças)',
        submitSending: 'Enviando…',
        downloadFullCv: 'Baixar Currículo Completo (PDF)',
        downloadFullCvAria: 'Baixar Currículo Completo (PDF) em português',
        sentFeedback: 'Mensagem enviada. Obrigado pelo contato!',
        fallbackFeedback: 'Finalize o envio no seu aplicativo de e-mail.',
        fallbackLink: 'Abrir mensagem novamente',
        otherChannelsAria: 'Outros canais de contato',
        emailChannel: 'E-mail',
        availabilityLine:
          'São Luís, MA • Disponível para oportunidades — Remoto / Híbrido / Presencial',
      },
    },
  },

  en: {
    meta: {
      title: 'GABBZ.DEV — Gabriel Castro | Interactive 3D Portfolio',
      description:
        'Interactive 3D portfolio of Gabriel Castro de Sousa (GabbzDev) — Software Engineering, Linux systems, web development, automation, and 3D worlds.',
    },
    header: {
      nav: {
        inicio: 'Home',
        sobre: 'About & Stack',
        projetos: 'Projects',
        experiencia: 'Experience',
        contato: 'Contact',
      },
      mainNavAria: 'Main navigation',
      mobileNavAria: 'Mobile navigation',
      openMenuAria: 'Open menu',
      closeMenuAria: 'Close menu',
      downloadCv: 'Download CV (PDF)',
      downloadCvAria: 'Download CV (PDF) in English',
      viewCvAria: 'View Resume in English (PDF, opens in a new tab)',
      languageSwitchAria: 'Switch language between Portuguese and English',
    },
    common: {
      loading3d: 'Loading 3D viewport…',
      webglFallback: '3D viewport is unavailable in this browser.',
      controls: {
        orbit: 'Orbit 360°',
        reset: 'Reset Camera',
        explode: 'Explode Bricks',
        explodeBuild: 'Explode Build',
        fullView: 'Full View',
        focusBlock: 'Focus Block',
      },
      toolbar: {
        heroLabel: 'Intro 3D controls',
        stackLabel: 'Tech tower 3D controls',
        projectsLabel: 'Projects 3D controls',
        timelineLabel: 'Timeline 3D controls',
        hint: 'Turn on Orbit 360° to rotate the scene.',
      },
    },
    footer: {
      navAria: 'Footer links',
      rights: 'All rights reserved.',
      builtWith: 'Built with React, TypeScript, Three.js, and Vite.',
      backToTop: 'Back to top',
    },
    step1: {
      badge: 'INTERACTIVE 3D PORTFOLIO • SOFTWARE ENGINEERING',
      availability: 'Open to opportunities • Remote / Hybrid / On-site',
      title: 'BUILDING SOFTWARE, BRICK BY BRICK.',
      subtitle: 'Gabriel Castro de Sousa • Software Developer',
      description:
        'Web development, Linux systems, automation, and 3D environments applied to real-world software. Scroll to explore my stack and projects.',
      primaryCta: 'Explore Build',
      secondaryCta: 'View Resume',
    },
    step2: {
      title: 'MY BUILDING BLOCKS',
      aboutCardTitle: 'THE BUILDER',
      bio: 'Software Engineering undergraduate at UNDB (expected graduation 07/2027), with a generalist mindset and hands-on experience across software engineering, web interfaces, automation, Linux environments, virtual reality, and programming instruction.',
      baseCardTitle: 'EDUCATION & LANGUAGES',
      education: {
        degree: 'B.Sc. in Software Engineering',
        institution: 'UNDB',
        period: '2023–2027',
      },
      courses: [
        { name: 'CS50', provider: 'Harvard / edX' },
        { name: 'Cybersecurity', provider: 'TryHackMe' },
      ],
      languages: [
        { name: 'Portuguese', level: 'Native' },
        { name: 'English', level: 'Fluent' },
        { name: 'Spanish', level: 'Advanced' },
      ],
      stackLayers: {
        languages: {
          title: 'Languages',
          items: ['Python', 'Java', 'C#', 'JavaScript', 'TypeScript', 'Lua', 'SQL', 'Shell Script'],
        },
        'web-data': {
          title: 'Web & Data',
          items: ['React', 'Node.js', 'REST APIs', 'HTML5', 'CSS3', 'MySQL', 'PostgreSQL'],
        },
        'systems-infra': {
          title: 'Systems & Infra',
          items: ['Linux', 'Docker', 'Git', 'GitHub'],
        },
        '3d-games-design': {
          title: '3D, Games & Design',
          items: ['Unity', 'Roblox Studio', 'Blender', 'Figma'],
        },
      },
    },
    step3: {
      title: 'FEATURED PROJECTS',
      specsTitle: 'TECHNICAL DECISIONS',
      pillarsTitle: 'ARCHITECTURE & PILLARS',
      defaultRole: 'Modular project baseplate',
      defaultHighlights: [
        'Linux systems, audiovisual automation, and multiplayer backend snapped onto one baseplate.',
        'The baseplate keeps an open slot reserved for upcoming projects.',
      ],
      structureTitle: 'COMPLETE STRUCTURE',
      defaultTitle: 'The complete build',
      defaultSummary:
        'Select a module to explore the project, its tech stack, and the technical decisions behind it.',
      status: { featured: 'Featured', evolving: 'Evolving' },
      privateBadge: 'Private Code • Case Study',
      openSlotBadge: 'Open slot',
      viewCode: 'View Repository',
      viewDemo: 'View Demo',
      requestDetails: 'Request technical walkthrough',
      focusBlock: 'Focus Block',
      mediaAlt: 'Screenshot of the {title} project',
      mediaText: {},
      projects: {
        'portable-penguin': {
          title: 'Portable Penguin',
          role: 'Portable Linux Workstation • Systems Engineering',
          stack: ['Fedora', 'Dracut / OverlayFS', 'LUKS2 & SELinux', 'Btrfs', 'KDE Wayland', 'Shell Script', 'Python', 'CI / Bats'],
          summary:
            'Full dev workstation (Fedora + KDE Wayland) running in RAM from USB 2.0, built for NVIDIA and AMD GPUs with hardened security and modular ricing.',
          highlights: [
            'Overcomes live-distro and slow-USB bottlenecks by running a full desktop in RAM through a custom fail-closed dracut module (95ramoverlay).',
            'Built to run cleanly across both NVIDIA and AMD architectures on KDE Wayland, addressing common Linux desktop stability issues on NVIDIA GPUs.',
            'Modular visual architecture powered by a single-source theme.conf and deterministic Python generator for palettes, SVGs, and layouts, enabling individual user ricing.',
            'Defensive Btrfs persistence with encrypted GPG backups, anti-corruption guards, unified CLI (penguin), 66 Bats tests, and CI (ShellCheck, Ruff, Gitleaks).',
          ],
          metrics: [
            { label: 'Execution & Boot', value: 'RAM OverlayFS (fail-closed Dracut)' },
            { label: 'Hardware & GPU', value: 'NVIDIA & AMD architectures (Wayland)' },
            { label: 'Modular Ricing', value: 'theme.conf + Python theme/SVG generator' },
            { label: 'Security & CI', value: 'LUKS2, SELinux, GPG, 66 Bats tests' },
          ],
        },
        'auto-cut-pipeline': {
          title: 'Automated Rough-Cut Pipeline',
          role: 'Audio and video automation',
          stack: ['Python', 'Automation', 'DaVinci Resolve'],
          summary:
            'Python tool that detects silences and repeated takes in video and audio and automates the rough cut, integrated with DaVinci Resolve. Active and being refined.',
          highlights: [
            'Automatic detection of silent segments and repeated takes in MP4/MOV',
            'Edit-ready timeline generation for DaVinci Resolve',
            'Automates the rough cut, a repetitive step of manual editing',
          ],
          metrics: [
            { label: 'Architecture', value: 'Rough-cut pipeline' },
            { label: 'Formats', value: 'MP4 / MOV' },
            { label: 'Integration', value: 'DaVinci Resolve' },
          ],
        },
        'smp-combat-system': {
          title: 'Modular SMP System',
          role: 'Professional server-sided architecture',
          stack: ['Java', 'Minecraft Forge 1.20.1', 'Server-sided', 'Modular Systems', 'Item System', 'Visual Effects'],
          summary:
            'Broad server-sided architecture in Java + Minecraft Forge 1.20.1 for multiplayer, with in-house modular systems, a custom item system, and integrated visual effects.',
          highlights: [
            'Authoritative server logic: client actions are validated before they change any state',
            'In-house modular systems with separated responsibilities, so each one evolves independently',
            'Custom item system integrated into the architecture',
            'Integrated visual effects, with the visual layer kept separate from server logic',
            'State integrity and tick performance considered from the module design onward',
          ],
          metrics: [
            { label: 'Architecture', value: 'Broad, server-sided, modular' },
            { label: 'Platform', value: 'Java + Forge 1.20.1' },
            { label: 'State', value: 'Validated on the server' },
            { label: 'Subsystems', value: 'Modules, items, visual effects' },
          ],
        },
        'expansion-slot': {
          title: 'Expansion Slot',
          role: 'Reserved for upcoming projects',
          stack: [],
          summary:
            'Open studs on the baseplate: new modules snap in here as they are published.',
          highlights: [
            'Modular architecture ready for new projects and 3D experiments',
            'Snaps onto the central build without changing the existing modules',
          ],
          metrics: [
            { label: 'Architecture', value: 'Modular baseplate slot' },
            { label: 'Status', value: 'Coming soon' },
          ],
        },
      },
    },
    step4: {
      title: "LET'S BUILD SOMETHING GREAT?",
      timelineTitle: 'INSTRUCTION MANUAL',
      technologiesLabel: 'Technologies and skills',
      technologyLabels: {
        'Gestão de Projetos': 'Project Management',
        'Cibersegurança': 'Cybersecurity',
        'Hacking Ético': 'Ethical Hacking',
        'Oficinas Técnicas': 'Technical Workshops',
        POO: 'OOP',
        'Estruturas de Dados': 'Data Structures',
        'Cliente-Servidor': 'Client-Server',
      },
      experiences: {
        'undb-software-house': {
          period: '07/2023 – 03/2025',
          role: 'Software Developer',
          organization: 'UNDB Software House',
          summary:
            'Built interactive virtual reality applications (Unity, C#, Blender), contributed to UNDB’s interactive VR university campus, and developed web interfaces (HTML5, CSS3, JS, Git).',
        },
        lasete: {
          period: '05/2025 – 04/2026',
          role: 'Projects Director',
          organization: 'LASETE (Academic Cybersecurity League)',
          summary:
            'Coordinated project scopes, timelines, and deliverables, organized cybersecurity and ethical hacking initiatives, and led hands-on technical workshops.',
        },
        kodland: {
          period: '02/2026 – Present',
          role: 'Lua Programming Instructor',
          organization: 'Kodland',
          location: 'Remote',
          summary:
            'Taught online programming and game development classes in Roblox Studio (logic, data structures, OOP, client-server architecture in Lua), performed code reviews, and mentored students on debugging.',
        },
      },
      contactPlacardTitle: 'Contact',
      contact: {
        title: 'Get in touch',
        subtitle: "Tell me what you'd like to build and leave your email for a reply.",
        emailLabel: 'Your email',
        emailPlaceholder: 'you@example.com',
        messageLabel: 'Proposal or message',
        messagePlaceholder: 'How can we work together?',
        emptyMessageValidity: 'Please enter a message to continue.',
        mailtoSubject: 'Inquiry from GABBZ.DEV portfolio',
        mailtoReplyPrefix: 'Reply email: ',
        submitIdle: 'Send Message (Snap Bricks)',
        submitSending: 'Sending…',
        downloadFullCv: 'Download Full Resume (PDF)',
        downloadFullCvAria: 'Download Full Resume (PDF) in English',
        sentFeedback: 'Message sent. Thanks for reaching out!',
        fallbackFeedback: 'Finish sending in your email app.',
        fallbackLink: 'Open message again',
        otherChannelsAria: 'Other contact channels',
        emailChannel: 'Email',
        availabilityLine:
          'São Luís, MA, Brazil • Open to opportunities — Remote / Hybrid / On-site',
      },
    },
  },
};
