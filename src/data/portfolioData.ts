export type PastelTone = 'lavender' | 'pink' | 'mint' | 'peach' | 'yellow' | 'blue';

export type ProjectCategory = 'Design' | 'Code' | 'Experimental';

export type PowerUpIconType =
  | 'creativity'
  | 'uiux'
  | 'htmlcss'
  | 'javascript'
  | 'communication'
  | 'problemSolving'
  | 'teamwork'
  | 'learning';

export interface ProjectLevel {
  id: string;
  levelNumber: string;
  title: string;
  category: ProjectCategory;
  shortDescription: string;
  fullStory: string;
  technologies: string[];
  role: string;
  year: string;
  thumbnail: string;
  tone: PastelTone;
  highlights: string[];
  liveUrl: string;
  repoUrl: string;
}

export interface PowerUpSkill {
  id: string;
  name: string;
  category: string;
  powerPoints: number;
  maxPoints: number;
  shortTag: string;
  description: string;
  icon: PowerUpIconType;
  tone: PastelTone;
}

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  url: string;
  tone: PastelTone;
}

/**
 * ============================================================================
 * ANJALI'S PORTFOLIO CONFIGURATION
 * Edit any text, image paths, projects, skills, or contact details below
 * to personalize the entire website in one place.
 * ============================================================================
 */

export const PASTEL_THEMES: Record<
  PastelTone,
  {
    surface: string;
    softBg: string;
    iconBg: string;
    accentText: string;
    hex: string;
  }
> = {
  lavender: {
    surface: 'bg-[#EFE7FF] dark:bg-[#241E38]',
    softBg: 'bg-[#F7F3FF] dark:bg-[#1D182C]',
    iconBg: 'bg-[#D9C4FF] dark:bg-[#3A2E5C]',
    accentText: 'text-[#5B35B5] dark:text-[#D5C2FF]',
    hex: '#D9C4FF',
  },
  pink: {
    surface: 'bg-[#FFE4F0] dark:bg-[#341E2B]',
    softBg: 'bg-[#FFF3F8] dark:bg-[#281822]',
    iconBg: 'bg-[#FFBBD9] dark:bg-[#572E45]',
    accentText: 'text-[#A8205D] dark:text-[#FFC2DF]',
    hex: '#FFBBD9',
  },
  mint: {
    surface: 'bg-[#DCFAEB] dark:bg-[#183128]',
    softBg: 'bg-[#F0FDF6] dark:bg-[#142720]',
    iconBg: 'bg-[#A6F0CC] dark:bg-[#234D3C]',
    accentText: 'text-[#126E47] dark:text-[#9CF3C8]',
    hex: '#A6F0CC',
  },
  peach: {
    surface: 'bg-[#FFE8D9] dark:bg-[#342319]',
    softBg: 'bg-[#FFF5EE] dark:bg-[#291C14]',
    iconBg: 'bg-[#FFC5A1] dark:bg-[#573725]',
    accentText: 'text-[#9F3F14] dark:text-[#FFCBA8]',
    hex: '#FFC5A1',
  },
  yellow: {
    surface: 'bg-[#FFF5C4] dark:bg-[#312B16]',
    softBg: 'bg-[#FFFBEB] dark:bg-[#262112]',
    iconBg: 'bg-[#FFE885] dark:bg-[#52461D]',
    accentText: 'text-[#7D5E00] dark:text-[#FFE994]',
    hex: '#FFE885',
  },
  blue: {
    surface: 'bg-[#DFF0FF] dark:bg-[#1A293B]',
    softBg: 'bg-[#F2F8FF] dark:bg-[#15202E]',
    iconBg: 'bg-[#B3DBFF] dark:bg-[#26415E]',
    accentText: 'text-[#185694] dark:text-[#B5DEFF]',
    hex: '#B3DBFF',
  },
};

export const profileData = {
  brandLogo: 'ANJALI.EXE',
  name: 'Anjali',
  headline: "HI, I'M ANJALI!",
  subtitle: 'Creative Mind. Curious Soul. Digital Dreamer.',
  tagline: 'Level Up Your Experience!',
  heroIntro:
    'I design playful, human-centered interfaces and build joyful web experiences inspired by classic 90s games, crisp visual storytelling, and thoughtful craft.',
  heroPrimaryCta: 'Explore My World',
  heroSecondaryCta: "Let's Connect",
  heroImage: '/src/assets/images/hero_pixel_world_1795862930209.jpg',
  heroImageAlt:
    'Pastel 8-bit pixel-art studio desk with retro monitor, handheld console, and floating clouds',
  playerStatus: {
    playerName: 'Anjali',
    playerClass: 'Creative Designer',
    level: 'LVL 99',
    location: 'Earth · Remote Friendly',
    statusText: 'Open for Creative Quests',
  },
  marqueeItems: [
    'Creative Mind',
    'Curious Soul',
    'Digital Dreamer',
    'UI/UX Craft',
    'Pixel Art Worlds',
    'Interactive Storytelling',
  ],
};

export const aboutData = {
  heading: 'Meet Player One!',
  photo: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_4.45.13_PM_34a2c735.jpeg',
  photoAlt: 'Portrait of Anjali smiling warmly',
  photoFrameTitle: 'PLAYER_01.JPG',
  paragraphs: [
    "Hey there! I'm Anjali — a creative designer and builder who believes the internet should feel a little more like opening your favorite childhood game cartridge: surprising, warm, and genuinely fun to explore.",
    'Whether I am sketching wireframes in Figma, polishing micro-interactions in CSS and JavaScript, or dreaming up pastel visual systems, I love turning complex ideas into clear, delightful digital products.',
  ],
  quickStats: [
    {
      label: 'Primary Class',
      value: 'UI/UX & Visual Craft',
      tone: 'lavender' as PastelTone,
    },
    {
      label: 'Favorite Co-Op',
      value: 'Design + Engineering',
      tone: 'mint' as PastelTone,
    },
    {
      label: 'Power Fuel',
      value: 'Iced Matcha & Lo-Fi Beats',
      tone: 'yellow' as PastelTone,
    },
    {
      label: 'Side Quests',
      value: 'Pixel Art & Sketchbooks',
      tone: 'pink' as PastelTone,
    },
  ],
};

export const projectsData: ProjectLevel[] = [
  {
    id: 'creative-playground',
    levelNumber: 'Level 01',
    title: 'Creative Playground',
    category: 'Design',
    shortDescription:
      'An interactive digital sandbox where makers experiment with pastel color palettes, modular stickers, and playful grid layouts.',
    fullStory:
      'Creative Playground started as a personal experiment to bring tactile joy back into digital layout tools. Users can snap modular blocks onto a pastel grid, remix typography pairings, and export ready-to-share moodboards without friction.',
    technologies: ['Figma', 'React', 'Tailwind CSS', 'Motion'],
    role: 'Lead Product Designer & Builder',
    year: '2026',
    thumbnail: '/src/assets/images/level_01_creative_playground_1795862930746.jpg',
    tone: 'mint',
    highlights: [
      'Modular drag-and-drop grid system with crisp snap feedback',
      'Curated pastel palette generator with built-in WCAG contrast checks',
      'Zero-clutter toolbar designed for rapid creative flow',
    ],
    liveUrl: 'https://example.com/creative-playground',
    repoUrl: 'https://github.com/Anjali28-hub',
  },
  {
    id: 'pixel-perfect-dreams',
    levelNumber: 'Level 02',
    title: 'Pixel Perfect Dreams',
    category: 'Code',
    shortDescription:
      'A nostalgic 90s desktop-inspired music player and journal web app wrapped in dreamy pastel window frames and soft cloud themes.',
    fullStory:
      'Built for late-night focus sessions, Pixel Perfect Dreams combines an atmospheric lo-fi cassette deck with a distraction-free daily reflection notepad. Every window frame, cursor, and button draws inspiration from beloved 16-bit operating systems.',
    technologies: ['HTML & CSS', 'JavaScript', 'Web Audio API', 'UI Systems'],
    role: 'UI Designer & Frontend Developer',
    year: '2026',
    thumbnail: '/src/assets/images/level_02_pixel_dreams_1795862931057.jpg',
    tone: 'pink',
    highlights: [
      'Custom retro window chrome with smooth keyboard-accessible controls',
      'Daylight and Starlight dual themes with soft pastel surface harmony',
      'Responsive touch-friendly cassette track switcher',
    ],
    liveUrl: 'https://example.com/pixel-perfect-dreams',
    repoUrl: 'https://github.com/Anjali28-hub',
  },
  {
    id: 'mission-big-ideas',
    levelNumber: 'Level 03',
    title: 'Mission Big Ideas',
    category: 'Design',
    shortDescription:
      'A guided storytelling and pitch-deck companion helping student founders and creators turn rough sketchbook notes into crisp launches.',
    fullStory:
      'Great ideas often stay trapped in messy notebooks. Mission Big Ideas transforms early brainstorming prompts into structured visual storyboards, helping creative teams align on user needs, narrative flow, and visual identity before writing a single line of code.',
    technologies: ['UX Research', 'Design Systems', 'Prototyping', 'Figma'],
    role: 'UX Architect',
    year: '2025',
    thumbnail: '/src/assets/images/level_03_mission_ideas_1795862931989.jpg',
    tone: 'peach',
    highlights: [
      'Step-by-step quest cards that break big launches into joyful milestones',
      'Collaborative storyboard templates tested with 25+ early creators',
      'High-contrast editorial typography paired with playful spot illustrations',
    ],
    liveUrl: 'https://example.com/mission-big-ideas',
    repoUrl: 'https://github.com/Anjali28-hub',
  },
  {
    id: 'bonus-round',
    levelNumber: 'Level 04',
    title: 'Bonus Round',
    category: 'Experimental',
    shortDescription:
      'A curated arcade vault of micro-games, CSS pixel-art experiments, and weekend creative coding challenges built purely for curiosity.',
    fullStory:
      'Bonus Round is my open-ended laboratory for testing new interaction patterns, tactile button physics, and pure CSS/SVG pixel illustrations. Each mini-experiment focuses on one delightful detail—from bouncy arcade cabinet switches to collectible trophy badges.',
    technologies: ['SVG Pixel Art', 'CSS Animations', 'TypeScript', 'React'],
    role: 'Creator & Visual Technologist',
    year: '2026',
    thumbnail: '/src/assets/images/level_04_bonus_round_1795862932148.jpg',
    tone: 'yellow',
    highlights: [
      '12 bite-sized interactive sketches running at a smooth 60fps',
      'Zero external image dependencies for vector pixel badges',
      'Full reduced-motion accessibility support across every animation',
    ],
    liveUrl: 'https://example.com/bonus-round',
    repoUrl: 'https://github.com/Anjali28-hub',
  },
];

export const skillsData: PowerUpSkill[] = [
  {
    id: 'creativity',
    name: 'Creativity',
    category: 'Imagination Boost',
    powerPoints: 98,
    maxPoints: 100,
    shortTag: '+Original Ideas',
    description:
      'Turning blank canvases into memorable visual worlds with unexpected metaphors, charming details, and fresh storytelling.',
    icon: 'creativity',
    tone: 'pink',
  },
  {
    id: 'ui-ux-design',
    name: 'UI/UX Design',
    category: 'Craft Mastery',
    powerPoints: 95,
    maxPoints: 100,
    shortTag: '+Clarity Shield',
    description:
      'Designing intuitive flows, balanced visual hierarchy, and accessible interfaces that feel effortless from the very first click.',
    icon: 'uiux',
    tone: 'lavender',
  },
  {
    id: 'html-css',
    name: 'HTML & CSS',
    category: 'Pixel Builder',
    powerPoints: 94,
    maxPoints: 100,
    shortTag: '+Responsive Grid',
    description:
      'Writing semantic markup, fluid Flexbox/Grid layouts, and silky micro-animations that look crisp on every screen size.',
    icon: 'htmlcss',
    tone: 'blue',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'Logic Spark',
    powerPoints: 88,
    maxPoints: 100,
    shortTag: '+Interactive Magic',
    description:
      'Bringing interfaces to life with clean component state, smooth DOM interactions, and thoughtful frontend architecture.',
    icon: 'javascript',
    tone: 'yellow',
  },
  {
    id: 'communication',
    name: 'Communication',
    category: 'Party Buff',
    powerPoints: 96,
    maxPoints: 100,
    shortTag: '+Shared Vision',
    description:
      'Translating design decisions clearly for teammates and stakeholders while listening deeply to user feedback.',
    icon: 'communication',
    tone: 'mint',
  },
  {
    id: 'problem-solving',
    name: 'Problem Solving',
    category: 'Boss Strategy',
    powerPoints: 92,
    maxPoints: 100,
    shortTag: '+Puzzle Key',
    description:
      'Breaking tricky user friction and technical constraints down into clear, testable, and human-friendly solutions.',
    icon: 'problemSolving',
    tone: 'peach',
  },
  {
    id: 'teamwork',
    name: 'Teamwork',
    category: 'Co-Op Mode',
    powerPoints: 95,
    maxPoints: 100,
    shortTag: '+2P Synergy',
    description:
      'Collaborating warmly across design, product, and engineering so every handoff feels seamless and supportive.',
    icon: 'teamwork',
    tone: 'pink',
  },
  {
    id: 'learning',
    name: 'Learning',
    category: 'Infinite XP',
    powerPoints: 99,
    maxPoints: 100,
    shortTag: '+Curiosity Aura',
    description:
      'Always exploring new tools, design systems, and creative coding tricks—treating every new project as a chance to level up.',
    icon: 'learning',
    tone: 'lavender',
  },
];

export const contactData = {
  heading: "LET'S PLAY TOGETHER!",
  message:
    'Have a fun project in mind, looking for a creative collaborator, or just want to swap favorite retro games and design ideas? Drop a coin in the slot and say hi!',
  email: '28anjalimishra@gmail.com',
  ctaLabel: 'Start Co-Op',
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: '@Anjali28-hub',
      url: 'https://github.com/Anjali28-hub',
      tone: 'lavender' as PastelTone,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'in/anjali-mishra-9a4217404',
      url: 'https://www.linkedin.com/in/anjali-mishra-9a4217404',
      tone: 'blue' as PastelTone,
    },
  ] satisfies SocialLink[],
};
