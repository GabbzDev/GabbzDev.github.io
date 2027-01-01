export type StackLayerId = 'languages' | 'web-data' | 'systems-infra' | '3d-games-design';

export interface StackLayer {
  id: StackLayerId;
  orderFromTop: 1 | 2 | 3 | 4;
  title: string;
  /** Literal color for the 3D tower; three.js cannot resolve CSS variables. */
  hex: string;
  /** Tower color in dark mode, when it differs from `hex`. */
  nightHex?: string;
  /** Themed color for the DOM. */
  cssColor: string;
  items: string[];
}

export const STACK_LAYERS: StackLayer[] = [
  {
    id: 'languages',
    orderFromTop: 1,
    title: 'Linguagens',
    hex: '#F5C518',
    nightHex: '#FF7A1A',
    cssColor: 'var(--accent)',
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
    hex: '#D92B2B',
    cssColor: 'var(--lego-red)',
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
    hex: '#1E64C8',
    cssColor: 'var(--lego-blue)',
    items: ['Linux', 'Docker', 'Git', 'GitHub'],
  },
  {
    id: '3d-games-design',
    orderFromTop: 4,
    title: '3D, Games & Design',
    hex: '#1F9D55',
    cssColor: 'var(--lego-green)',
    items: ['Unity', 'Roblox Studio', 'Blender', 'Figma'],
  },
];
