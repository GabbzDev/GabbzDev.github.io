export type Vec3Tuple = [number, number, number];

export type ProjectStatus = 'featured' | 'in-progress' | 'coming-soon';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectModule {
  id: string;
  code: string;
  role: string;
  title: string;
  subtitle: string;
  stack: string[];
  summary: string;
  highlights: string[];
  metrics: ProjectMetric[];
  githubUrl: string | null;
  demoUrl: string | null;
  status: ProjectStatus;
  color: string;
  modelPath: string | null;
  gridSlot: Vec3Tuple;
  focusOffset: Vec3Tuple;
  explodeVector: Vec3Tuple;
}

export const PROJECTS: ProjectModule[] = [
  {
    id: 'portable-penguin',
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
    githubUrl: 'https://github.com/GabbzDev',
    demoUrl: null,
    status: 'featured',
    color: '#1E64C8',
    modelPath: 'models/portable-penguin.glb',
    gridSlot: [0, 0, 0],
    focusOffset: [0, 0.4, 3.6],
    explodeVector: [0, -1.1, 0],
  },
  {
    id: 'auto-cut-pipeline',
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
    githubUrl: 'https://github.com/GabbzDev',
    demoUrl: null,
    status: 'featured',
    color: '#D92B2B',
    modelPath: 'models/auto-cut-pipeline.glb',
    gridSlot: [0, 1.2, 0],
    focusOffset: [0, 1.5, 3.4],
    explodeVector: [0, 1.2, 0.6],
  },
  {
    id: 'smp-combat-system',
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
    githubUrl: 'https://github.com/GabbzDev',
    demoUrl: null,
    status: 'featured',
    color: '#1F9D55',
    modelPath: 'models/smp-combat-system.glb',
    gridSlot: [1.6, 0.6, 0],
    focusOffset: [1.8, 0.9, 3.4],
    explodeVector: [1.6, 0.4, -0.4],
  },
  {
    id: 'expansion-slot',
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
    githubUrl: null,
    demoUrl: null,
    status: 'coming-soon',
    color: '#9CA3AF',
    modelPath: null,
    gridSlot: [-1.6, 0.4, 0.4],
    focusOffset: [-1.8, 0.8, 3.4],
    explodeVector: [-1.6, 0.5, 0.6],
  },
];
