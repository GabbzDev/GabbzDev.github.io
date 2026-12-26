export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location?: string;
  side: 'left' | 'right';
  accentColor: string;
  summary: string;
  technologies: string[];
}

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'undb-software-house',
    period: '07/2023 – 03/2025',
    role: 'Desenvolvedor',
    organization: 'Software House, UNDB',
    side: 'left',
    accentColor: '#1F9D55',
    summary:
      'Aplicações interativas em realidade virtual (Unity, C#, Blender), participação na construção do campus universitário interativo da UNDB em RV e interfaces web (HTML5, CSS3, JS, Git).',
    technologies: ['Unity', 'C#', 'Blender', 'HTML5', 'CSS3', 'JavaScript', 'Git'],
  },
  {
    id: 'lasete',
    period: '05/2025 – 04/2026',
    role: 'Diretor de Projetos',
    organization: 'LASETE (Liga Acadêmica de Segurança)',
    side: 'right',
    accentColor: '#1E64C8',
    summary:
      'Coordenação de escopos, cronogramas e entregas, organização de iniciativas de cibersegurança/hacking ético e ministração de oficinas técnicas.',
    technologies: ['Gestão de Projetos', 'Cibersegurança', 'Hacking Ético', 'Oficinas Técnicas'],
  },
  {
    id: 'kodland',
    period: '02/2026 – Atual',
    role: 'Professor de Programação em Lua',
    organization: 'Kodland',
    location: 'Remoto',
    side: 'left',
    accentColor: '#F5C518',
    summary:
      'Aulas online de programação e criação de jogos no Roblox Studio (lógica, estruturas de dados, POO, cliente-servidor em Lua), revisão de código e apoio em depuração.',
    technologies: ['Lua', 'Roblox Studio', 'POO', 'Estruturas de Dados', 'Cliente-Servidor'],
  },
];
