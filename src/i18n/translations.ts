import type { CourseEntry, EducationEntry, LanguageSkill } from '../data/profile';
import type { ProjectMetric } from '../data/projects';
import type { StackLayerId } from '../data/stack';
import type { SectionAnchor } from '../hooks/useScrollSync';
import type { Locale } from './detectLocale';

export interface LocalizedStackLayer {
  title: string;
  items: string[];
}

export interface LocalizedProjectCopy {
  code: string;
  role: string;
  title: string;
  subtitle: string;
  stack: string[];
  summary: string;
  highlights: string[];
  metrics: ProjectMetric[];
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
    languageSwitchAria: string;
  };
  common: {
    stepPrefix: string;
    interactivePill: string;
    scrollCue: string;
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
  };
  step1: {
    badge: string;
    title: string;
    subtitle: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
  };
  step2: {
    badge: string;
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
    badge: string;
    title: string;
    fullViewCounter: string;
    specsTitle: string;
    defaultRole: string;
    defaultHighlights: string[];
    structureTitle: string;
    moduleLabels: Record<string, string>;
    defaultTitle: string;
    defaultSummary: string;
    viewCode: string;
    viewDemo: string;
    inDevelopment: string;
    focusBlock: string;
    projects: Record<string, LocalizedProjectCopy>;
  };
  step4: {
    badge: string;
    title: string;
    subtitle: string;
    timelineTitle: string;
    timelineBadges: Record<'undb-software-house' | 'lasete' | 'kodland', string>;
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
        sobre: 'Sobre',
        stack: 'Stack',
        projetos: 'Projetos',
        experiencia: 'Experiência',
        contato: 'Contato',
      },
      mainNavAria: 'Navegação principal',
      mobileNavAria: 'Navegação mobile',
      openMenuAria: 'Abrir menu',
      closeMenuAria: 'Fechar menu',
      downloadCv: 'Baixar CV (PDF)',
      languageSwitchAria: 'Alternar idioma entre Português e Inglês',
    },
    common: {
      stepPrefix: 'PASSO',
      interactivePill: '3D • INTERATIVO',
      scrollCue: 'ROLE PARA...',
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
    },
    step1: {
      badge: 'ENGENHARIA DE SOFTWARE',
      title: 'CONSTRUINDO SOFTWARE, BLOCO POR BLOCO.',
      subtitle: 'Gabriel Castro de Sousa • Desenvolvedor de Software',
      description:
        'Perfil generalista unindo desenvolvimento web, sistemas Linux, automação e mundos 3D — role a página para montar a estrutura em tempo real.',
      primaryCta: 'Explorar Construção',
      secondaryCta: 'Ver Currículo',
    },
    step2: {
      badge: 'SOBRE & STACK',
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
      badge: 'CONSTRUÇÃO MODULAR',
      title: 'PROJETOS EM DESTAQUE',
      fullViewCounter: 'VISÃO COMPLETA',
      specsTitle: 'ESPECIFICAÇÕES DO BLOCO',
      defaultRole: 'Base modular com três projetos',
      defaultHighlights: [
        'Um núcleo de sistemas Linux, um módulo de automação audiovisual e uma ala de simulação multiplayer.',
        'A base mantém um encaixe livre para futuros projetos.',
      ],
      structureTitle: 'ESTRUTURA COMPLETA',
      moduleLabels: {
        'portable-penguin': 'Portable Penguin',
        'auto-cut-pipeline': 'Pipeline de Corte Automático',
        'smp-combat-system': 'Sistema Modular SMP',
        'expansion-slot': 'Slot #04+ Em Expansão',
      },
      defaultTitle: 'A construção completa',
      defaultSummary:
        'Escolha um módulo para conhecer o projeto, suas tecnologias e seu papel na construção.',
      viewCode: 'Ver Código (GitHub)',
      viewDemo: 'Ver Detalhes / Demo',
      inDevelopment: 'Em Desenvolvimento',
      focusBlock: 'Focar Bloco',
      projects: {
        'portable-penguin': {
          code: 'Módulo #01',
          role: 'Bloco de Fundação / Núcleo de Sistema',
          title: 'Portable Penguin',
          subtitle: 'SO Linux Portátil em USB',
          stack: ['Fedora', 'Shell Script', 'Btrfs', 'LUKS2'],
          summary:
            'Ambiente Linux Fedora bootável em USB com criptografia LUKS2, overlay em RAM, persistência em Btrfs e scripts Shell para provisionamento automático.',
          highlights: [
            'Criptografia de disco completa com LUKS2 para portabilidade segura',
            'Overlay em RAM combinado com subvolumes Btrfs persistentes',
            'Provisionamento automatizado via scripts Shell reproduzíveis',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Base Estrutural' },
            { label: 'Segurança', value: 'LUKS2 + Btrfs' },
          ],
        },
        'auto-cut-pipeline': {
          code: 'Módulo #02',
          role: 'Bloco de Estúdio / Ala de Automação',
          title: 'Pipeline de Corte Automático',
          subtitle: 'Automação de Decupagem de Áudio e Vídeo',
          stack: ['Python', 'Automação', 'DaVinci Resolve'],
          summary:
            'Ferramenta em Python que detecta silêncios e takes repetidos em vídeos/áudios (MP4, MOV) e automatiza a decupagem bruta integrada ao DaVinci Resolve.',
          highlights: [
            'Detecção automática de trechos silenciosos e takes repetidos em MP4/MOV',
            'Geração de timeline pronta para edição integrada ao DaVinci Resolve',
            'Redução drástica do tempo manual de decupagem bruta',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Pipeline de decupagem' },
            { label: 'Formatos', value: 'MP4 / MOV' },
            { label: 'Integração', value: 'DaVinci Resolve' },
          ],
        },
        'smp-combat-system': {
          code: 'Módulo #03',
          role: 'Bloco de Arena / Módulo de Simulação',
          title: 'Sistema Modular de Combate e Servidor SMP',
          subtitle: 'Mod & Servidor Multiplayer (Minecraft 1.21.1)',
          stack: ['Java', 'Fabric', 'Arquitetura Modular'],
          summary:
            'Mod e servidor multiplayer (Minecraft 1.21.1) com arquitetura modular separando lógica de servidor e camada visual, com mecânicas de combate e controle de estado.',
          highlights: [
            'Separação estrita entre lógica autoritativa de servidor e camada visual',
            'Mecânicas de combate customizadas com controle determinístico de estado',
            'Estrutura modular extensível sobre Fabric para Minecraft 1.21.1',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Servidor e camada visual separados' },
            { label: 'Plataforma', value: 'Minecraft 1.21.1' },
            { label: 'Loader', value: 'Fabric (Java)' },
          ],
        },
        'expansion-slot': {
          code: 'Slot #04+',
          role: 'Pinos Livres / Canteiro de Obras',
          title: 'Espaço de Expansão',
          subtitle: 'Projetos Futuros',
          stack: ['Em breve'],
          summary:
            'Pinos livres reservados na baseplate — novos módulos se acoplam aqui conforme publicados.',
          highlights: [
            'Arquitetura modular pronta para novos projetos e experimentos 3D',
            'Encaixe direto na construção central sem quebrar a experiência',
          ],
          metrics: [
            { label: 'Arquitetura', value: 'Encaixe modular na base' },
            { label: 'Status', value: 'Em breve' },
            { label: 'Encaixe', value: 'Modular' },
          ],
        },
      },
    },
    step4: {
      badge: 'EXPERIÊNCIA & CONTATO',
      title: 'VAMOS CONSTRUIR ALGO INCRÍVEL?',
      subtitle: 'Uma jornada pela realidade virtual, pela segurança e pelo ensino de programação.',
      timelineTitle: 'MANUAL DE INSTRUÇÕES',
      timelineBadges: {
        'undb-software-house': 'Realidade virtual',
        lasete: 'Cibersegurança',
        kodland: 'Lua / Roblox',
      },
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
        sobre: 'About',
        stack: 'Stack',
        projetos: 'Projects',
        experiencia: 'Experience',
        contato: 'Contact',
      },
      mainNavAria: 'Main navigation',
      mobileNavAria: 'Mobile navigation',
      openMenuAria: 'Open menu',
      closeMenuAria: 'Close menu',
      downloadCv: 'Download CV (PDF)',
      languageSwitchAria: 'Switch language between Portuguese and English',
    },
    common: {
      stepPrefix: 'STEP',
      interactivePill: '3D • INTERACTIVE',
      scrollCue: 'SCROLL TO...',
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
    },
    step1: {
      badge: 'SOFTWARE ENGINEERING',
      title: 'BUILDING SOFTWARE, BRICK BY BRICK.',
      subtitle: 'Gabriel Castro de Sousa • Software Developer',
      description:
        'Generalist engineer blending web development, Linux systems, automation, and 3D worlds — scroll to assemble the build in real time.',
      primaryCta: 'Explore Build',
      secondaryCta: 'View Resume',
    },
    step2: {
      badge: 'ABOUT & STACK',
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
      badge: 'MODULAR BUILD',
      title: 'FEATURED PROJECTS',
      fullViewCounter: 'FULL VIEW',
      specsTitle: 'BLOCK SPECIFICATIONS',
      defaultRole: 'Modular baseplate with three projects',
      defaultHighlights: [
        'A Linux systems core, an audiovisual automation module, and a multiplayer simulation wing.',
        'The baseplate keeps an open slot reserved for upcoming projects.',
      ],
      structureTitle: 'COMPLETE STRUCTURE',
      moduleLabels: {
        'portable-penguin': 'Portable Penguin',
        'auto-cut-pipeline': 'Automated Audio & Video Rough-Cut Pipeline',
        'smp-combat-system': 'Modular Combat System & SMP Server',
        'expansion-slot': 'Slot #04+ Expanding',
      },
      defaultTitle: 'The complete build',
      defaultSummary:
        'Select a module to explore the project, its tech stack, and its role in the build.',
      viewCode: 'View Code (GitHub)',
      viewDemo: 'View Details / Demo',
      inDevelopment: 'In Development',
      focusBlock: 'Focus Block',
      projects: {
        'portable-penguin': {
          code: 'Module #01',
          role: 'Foundation Block / Systems Core',
          title: 'Portable Penguin',
          subtitle: 'Portable Bootable Linux OS on USB',
          stack: ['Fedora', 'Shell Script', 'Btrfs', 'LUKS2'],
          summary:
            'Bootable Fedora Linux environment on USB featuring full-disk LUKS2 encryption, RAM overlay, Btrfs persistence, and Shell scripts for automated provisioning.',
          highlights: [
            'Full-disk LUKS2 encryption for secure portability across hosts',
            'RAM overlay paired with persistent Btrfs subvolumes',
            'Automated, reproducible provisioning via Shell scripts',
          ],
          metrics: [
            { label: 'Architecture', value: 'Structural Base' },
            { label: 'Security', value: 'LUKS2 + Btrfs' },
          ],
        },
        'auto-cut-pipeline': {
          code: 'Module #02',
          role: 'Studio Block / Automation Wing',
          title: 'Automated Audio & Video Rough-Cut Pipeline',
          subtitle: 'Silence & Repeated-Take Rough-Cut Automation',
          stack: ['Python', 'Automation', 'DaVinci Resolve'],
          summary:
            'Python tool that detects silences and repeated takes in video/audio files (MP4, MOV) and automates rough-cut timelines integrated with DaVinci Resolve.',
          highlights: [
            'Automatic detection of silent segments and repeated takes in MP4/MOV',
            'Edit-ready timeline generation integrated directly with DaVinci Resolve',
            'Drastic reduction in manual rough-cut editing time',
          ],
          metrics: [
            { label: 'Architecture', value: 'Rough-cut pipeline' },
            { label: 'Formats', value: 'MP4 / MOV' },
            { label: 'Integration', value: 'DaVinci Resolve' },
          ],
        },
        'smp-combat-system': {
          code: 'Module #03',
          role: 'Arena Block / Simulation Module',
          title: 'Modular Combat System & SMP Server',
          subtitle: 'Multiplayer Mod & Server (Minecraft 1.21.1)',
          stack: ['Java', 'Fabric', 'Modular Architecture'],
          summary:
            'Multiplayer mod and server (Minecraft 1.21.1) built with a modular architecture separating authoritative server logic from the visual layer, featuring custom combat mechanics and state control.',
          highlights: [
            'Strict separation between authoritative server logic and client visual layer',
            'Custom combat mechanics with deterministic state management',
            'Extensible modular structure built on Fabric for Minecraft 1.21.1',
          ],
          metrics: [
            { label: 'Architecture', value: 'Decoupled server & visual layers' },
            { label: 'Platform', value: 'Minecraft 1.21.1' },
            { label: 'Loader', value: 'Fabric (Java)' },
          ],
        },
        'expansion-slot': {
          code: 'Slot #04+',
          role: 'Open Studs / Construction Site',
          title: 'Expansion Slot',
          subtitle: 'Upcoming Projects',
          stack: ['Coming soon'],
          summary:
            'Open studs reserved on the baseplate — new modules snap right in as they are published.',
          highlights: [
            'Modular architecture ready for new projects and 3D experiments',
            'Snaps directly onto the central build without breaking the experience',
          ],
          metrics: [
            { label: 'Architecture', value: 'Modular baseplate slot' },
            { label: 'Status', value: 'Coming soon' },
            { label: 'Mount', value: 'Modular' },
          ],
        },
      },
    },
    step4: {
      badge: 'EXPERIENCE & CONTACT',
      title: "LET'S BUILD SOMETHING GREAT?",
      subtitle: 'A journey across virtual reality, cybersecurity, and programming education.',
      timelineTitle: 'INSTRUCTION MANUAL',
      timelineBadges: {
        'undb-software-house': 'Virtual Reality',
        lasete: 'Cybersecurity',
        kodland: 'Lua / Roblox',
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
