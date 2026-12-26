export type StackLayerId = 'languages' | 'web-data' | 'systems-infra' | '3d-games-design';

export interface StackLayer {
  id: StackLayerId;
  orderFromTop: 1 | 2 | 3 | 4;
  title: string;
  colorName: string;
  hex: string;
  items: string[];
}

export const STACK_LAYERS: StackLayer[] = [
  {
    id: 'languages',
    orderFromTop: 1,
    title: 'Linguagens',
    colorName: 'Amarelo',
    hex: '#F5C518',
    items: [
      'Python',
      'Java',
      'C#',
      'JavaScript',
      'TypeScript',
      'Lua',
      'SQL',
      'Shell Script',
    ],
  },
  {
    id: 'web-data',
    orderFromTop: 2,
    title: 'Web & Dados',
    colorName: 'Vermelho',
    hex: '#D92B2B',
    items: [
      'React',
      'Node.js',
      'APIs REST',
      'HTML5',
      'CSS3',
      'MySQL',
      'PostgreSQL',
    ],
  },
  {
    id: 'systems-infra',
    orderFromTop: 3,
    title: 'Sistemas & Infra',
    colorName: 'Azul',
    hex: '#1E64C8',
    items: ['Linux', 'Docker', 'Git', 'GitHub'],
  },
  {
    id: '3d-games-design',
    orderFromTop: 4,
    title: '3D, Games & Design',
    colorName: 'Verde',
    hex: '#1F9D55',
    items: ['Unity', 'Roblox Studio', 'Blender', 'Figma'],
  },
];
