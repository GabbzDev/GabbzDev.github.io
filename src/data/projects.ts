export type Vec3Tuple = [number, number, number];

/** Everything the 3D hub needs to place one block on the baseplate. Visible copy lives in `translations.ts`. */
export interface ProjectModule {
  id: string;
  color: string;
  modelPath?: string;
  gridSlot: Vec3Tuple;
  focusOffset: Vec3Tuple;
  explodeVector: Vec3Tuple;
}

/** Each id needs its copy in `step3.projects` (pt and en); TypeScript reports a missing one. */
export type ProjectId = 'portable-penguin' | 'auto-cut-pipeline' | 'smp-combat-system';

export interface ProjectMedia {
  /** Path served from `public/`, e.g. `/projects/portable-penguin.webp`. */
  src: string;
  /** Keys of `step3.mediaText` (pt and en). Without `altKey`, the alt text is built from the title. */
  altKey?: string;
  captionKey?: string;
}

export interface Project extends ProjectModule {
  id: ProjectId;
  /** Maturity of the project. Independent of `demoUrl`: a private case study can be finished. */
  status: 'featured' | 'evolving';
  repoVisibility: 'public' | 'private';
  /** URL of the repository itself (never the profile page). Only used while the repository is public. */
  githubUrl: string | null;
  demoUrl: string | null;
  /** Screenshot or GIF. While null, the card shows the technical pillars instead. */
  media?: ProjectMedia | null;
}

export const PROJECTS: Project[] = [
  {
    id: 'portable-penguin',
    status: 'featured',
    repoVisibility: 'public',
    githubUrl: 'https://github.com/GabbzDev/Portable-Penguin',
    demoUrl: null,
    media: null,
    color: '#1E64C8',
    gridSlot: [0, 0, 1],
    focusOffset: [0.7, 1.45, 3.6],
    explodeVector: [0, -1.1, 0.5],
  },
  {
    id: 'auto-cut-pipeline',
    status: 'evolving',
    repoVisibility: 'private',
    githubUrl: null,
    demoUrl: null,
    media: null,
    color: '#D92B2B',
    gridSlot: [0, 0, -2.2],
    focusOffset: [-0.6, 2.1, 3.4],
    explodeVector: [0, 1.1, -0.4],
  },
  {
    id: 'smp-combat-system',
    status: 'featured',
    repoVisibility: 'private',
    githubUrl: null,
    demoUrl: null,
    media: null,
    color: '#1F9D55',
    gridSlot: [2.2, 0, 0],
    focusOffset: [2.1, 1.7, 3.3],
    explodeVector: [0.7, -0.9, 0],
  },
];

/** Free spot on the baseplate. It is scenery, not a project, so it carries no project metadata. */
export const EXPANSION_SLOT: ProjectModule & { id: 'expansion-slot' } = {
  id: 'expansion-slot',
  color: '#9CA3AF',
  gridSlot: [-2.2, 0, 0],
  focusOffset: [-1.7, 1.7, 3.4],
  explodeVector: [-0.7, -0.9, 0],
};

export const HUB_MODULES = [...PROJECTS, EXPANSION_SLOT];
