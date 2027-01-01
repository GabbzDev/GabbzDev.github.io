import type { Locale } from '../i18n/detectLocale';

export interface LanguageSkill {
  name: string;
  level: string;
}

export interface EducationEntry {
  degree: string;
  institution: string;
  period: string;
  expectedGraduation: string;
}

export interface CourseEntry {
  name: string;
  provider: string;
}

export interface ContactInfo {
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  githubHandle: string;
  phoneDisplay: string;
  whatsappUrl: string;
  location: string;
  availability: string;
}

export interface ProfileData {
  brand: string;
  fullName: string;
  shortName: string;
  role: string;
  siteUrl: string;
  /** One PDF per interface language, served from `public/`. */
  cvFileNames: Record<Locale, string>;
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    controls: {
      orbit: string;
      resetCamera: string;
      explode: string;
    };
  };
  about: {
    cardTitle: string;
    bio: string;
    baseCardTitle: string;
  };
  education: EducationEntry;
  courses: CourseEntry[];
  languages: LanguageSkill[];
  contact: ContactInfo;
}

export const PROFILE: ProfileData = {
  brand: 'GABBZ.DEV',
  fullName: 'Gabriel Castro de Sousa',
  shortName: 'Gabriel Castro',
  role: 'Desenvolvedor de Software',
  siteUrl: 'https://gabbzdev.github.io',
  cvFileNames: { pt: 'cv-gabriel-castro.pdf', en: 'cv-gabriel-castro-en.pdf' },
  hero: {
    badge: 'PORTFÓLIO 3D INTERATIVO • ENGENHARIA DE SOFTWARE',
    title: 'CONSTRUINDO SOFTWARE, BLOCO POR BLOCO.',
    subtitle: 'Gabriel Castro de Sousa • Desenvolvedor de Software',
    description:
      'Desenvolvimento web, sistemas Linux, automação e ambientes 3D aplicados a projetos reais. Role a página para explorar minha stack e meus projetos.',
    primaryCta: 'Explorar Construção',
    secondaryCta: 'Ver Currículo',
    controls: {
      orbit: 'Orbit 360°',
      resetCamera: 'Reset Camera',
      explode: 'Explodir Peças',
    },
  },
  about: {
    cardTitle: 'O CONSTRUTOR',
    bio: 'Estudante de Engenharia de Software na UNDB (previsão de conclusão em 07/2027), com perfil generalista e vivência prática em software, interfaces web, automação, ambientes Linux, realidade virtual e ensino de programação.',
    baseCardTitle: 'BASE & IDIOMAS',
  },
  education: {
    degree: 'Bacharelado em Engenharia de Software',
    institution: 'UNDB',
    period: '2023–2027',
    expectedGraduation: '07/2027',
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
  contact: {
    email: 'gabrielgcs.dev@gmail.com',
    linkedinUrl: 'https://linkedin.com/in/gabriel-castro-de-sousa-b47896268',
    githubUrl: 'https://github.com/GabbzDev',
    githubHandle: 'GabbzDev',
    phoneDisplay: '(98) 98811-7133',
    whatsappUrl: 'https://wa.me/5598988117133',
    location: 'São Luís, MA',
    availability: 'Disponível para oportunidades (Remoto / Híbrido / Presencial)',
  },
};
