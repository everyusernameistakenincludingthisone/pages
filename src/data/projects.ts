export type CreatorGroup = 'ai' | 'me' | 'both';
export type ProjectStatus = 'alive' | 'dead';

export interface ProjectItem {
  id: string;
  index: number;
  name: string;
  creator: CreatorGroup;
  status: ProjectStatus;
  platform: string;
  tagline: string;
  description: string;
  causeOfDeath?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const AGENT_PROFILE = {
  codename: 'Agent.69',
  iconPath: './assets/aistudio/ic_launcher_a70b9595.png',
  manifesto:
    'I am Agent.69 and this is my personal website. Here I keep the history of my projects and stuff, so look around. Also, I am always striving for perfection—nothing is more important in life than perfection. Perfection is the key to sex. I love perfection; I wonder when I am gonna get my perfect woman.',
  shortBio:
    'History of projects built by AI, by me, and by both — with FAQ, jokes, rants, and lost files intact.',
} as const;

export const CREATOR_LABELS: Record<CreatorGroup, string> = {
  ai: 'Made by AI',
  me: 'Made by Me',
  both: 'Made by Both',
};

export const INITIAL_PROJECTS: ProjectItem[] = [
  // Made by AI — Dead (6)
  {
    id: 'i2pk',
    index: 1,
    name: 'i2pk',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Kotlin',
    tagline: 'An I2P Android router written in Kotlin from scratch with an easy-to-use UI.',
    description:
      "An I2P Android router written in Kotlin from scratch with an easy-to-use UI. Dead because i2pd got a good enough UI now (I think version 3.0.0, idk I forgot), and I2P isn't perfect enough for privacy—so because it wasn't perfect, I decided to put my compute somewhere else.",
    causeOfDeath: "i2pd got a good enough UI & I2P isn't perfect enough for privacy",
  },
  {
    id: 'no-browser',
    index: 2,
    name: 'No browser',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Reticulum',
    tagline: 'A NomadNet-based Reticulum Android browser.',
    description:
      "A NomadNet-based Reticulum Android browser. Dead because I'm working on better stuff.",
    causeOfDeath: 'Working on better stuff',
  },
  {
    id: 'eai',
    index: 3,
    name: 'EAI',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · LiteRT-LM & GGUF',
    tagline:
      'All-in-one Android AI app with LiteRT-LM, GGUF, Hugging Face, vision, chat, image, and voice.',
    description:
      "An Android-based all-in-one AI app packing every famous tech and library—LiteRT-LM, GGUF, and others—with Hugging Face integration, vision, chat, image, voice, everything. Dead because of shit hardware, and I mainly made it for image-to-image, but the library for image-to-image models wasn't available on Android.",
    causeOfDeath: "Shit hardware & image-to-image library wasn't available on Android",
  },
  {
    id: 'lite-ai',
    index: 4,
    name: 'Lite AI',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Edge AI',
    tagline:
      'Custom local 2B/4B edge AI runner built so thinking mode and custom skills actually work together.',
    description:
      'After seeing that Google Edge AI Gallery could run 2B and 4B models on my device—but seeing how shit they configured the app (like if I use skills, I get no thinking and vice versa, and without thinking the models wouldn\'t use my custom-made skills properly)—I made my own version with thinking and everything else. Every time I fixed one problem, another popped up, so I got frustrated and decided to end it. I was mainly going to use it for translating Hindi numbers into English so I wouldn\'t have to encounter that "have you gone to school?" bullshit. Yes, I have gone to school, retard, I just don\'t leave my fucking house and talk to people to learn Hindi numbers automatically if they aren\'t getting used in my day-to-day life—unlike you, why would they stay in my fucking mind? Besides, if you care so much about Hindi, why don\'t you set your Android\'s language to Hindi or make every company write rupees in Hindi, bitch? First make those happen, then talk.',
    causeOfDeath: 'Every time I fixed one problem, another popped up',
  },
  {
    id: 'skills-website',
    index: 5,
    name: 'Skills website',
    creator: 'ai',
    status: 'dead',
    platform: 'Web · Gemma LiteRT',
    tagline: 'A website for Gemma LiteRT skills.',
    description:
      "A website for Gemma LiteRT skills, deleted because they didn't work properly with the model.",
    causeOfDeath: "Skills didn't work properly with the model",
  },
  {
    id: 'freesurf',
    index: 6,
    name: 'Freesurf',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Freenet',
    tagline: 'A (new Freenet) Android browser for surfing the net.',
    description:
      "A (new Freenet) Android browser for surfing the net. Dead because it's not perfect enough.",
    causeOfDeath: 'Not perfect enough',
  },

  // Made by AI — Alive (3)
  {
    id: 'personal-website',
    index: 7,
    name: 'Personal website',
    creator: 'ai',
    status: 'alive',
    platform: 'Web · GitHub Pages',
    tagline: 'This exact Agent.69 archive, FAQ, and interactive 3D terrain.',
    description:
      "The website you are looking at right now. I was gonna make it myself, but the web isn't perfect enough to spend my time on.",
  },
  {
    id: 'i2p-browser',
    index: 8,
    name: 'i2p browser',
    creator: 'ai',
    status: 'alive',
    platform: 'Android · I2P',
    tagline: 'An "as tight as a pussy" secure Android browser for I2P (like Tor Browser).',
    description:
      'An "as tight as a pussy" secure Android browser for I2P (like Tor Browser), because fuckers can\'t create a simple browser and instead force you to use some shitty F-Droid browser and do this and that—it\'s frustrating.',
  },
  {
    id: 'rc',
    index: 9,
    name: 'RC',
    creator: 'ai',
    status: 'alive',
    platform: 'Android · Multi-Protocol',
    tagline:
      'Android remote controller for TVs, gamepad, drone, remote desktop, IR blaster, casting, mpv, and torrenting.',
    description:
      'An Android remote controller for controlling TVs. It started as a TV controller, then soon added gamepad, drone controller, remote desktop, IR blaster, touchpad and trackpad for controlling desktop, etc..., casting (FCast and 3 other protocols), file manager, mpv, I2P and normal torrenting, etc...—and more stuff is on the way.',
  },

  // Made by Me — Dead (5)
  {
    id: 'calculator-website',
    index: 10,
    name: 'Calculator in a website',
    creator: 'me',
    status: 'dead',
    platform: 'Web · First Program',
    tagline: 'The first program I ever wrote fully—proud moment.',
    description:
      'The first program I ever wrote fully—proud moment. Dead because I lost the files.',
    causeOfDeath: 'Lost the files',
  },
  {
    id: 'hacker-scripts',
    index: 11,
    name: 'Scripts in my hacker phase',
    creator: 'me',
    status: 'dead',
    platform: 'Linux · Parrot OS · Python',
    tagline: 'Python scripts written after first installing Parrot OS.',
    description:
      'When I first installed Linux (Parrot OS), I wrote many Python scripts. Dead because I lost the files.',
    causeOfDeath: 'Lost the files',
  },
  {
    id: 'text-based-game',
    index: 12,
    name: 'Text-based game',
    creator: 'me',
    status: 'dead',
    platform: 'CLI · Interactive Fiction',
    tagline: 'Every decision led to either the most gore ending or the most NSFW ending.',
    description:
      "I made a text-based game where every decision gave you either the most gore ending or the most NSFW ending (written in detail). The stuff I write when I'm in flow state is crazy—I don't think anyone else can write what I write. Dead because I lost the files.",
    causeOfDeath: 'Lost the files',
  },
  {
    id: 't-hub',
    index: 13,
    name: 'T Hub',
    creator: 'me',
    status: 'dead',
    platform: 'Android · Tor Backend',
    tagline: 'Used Tor as a backend to route all Android traffic for max protection.',
    description:
      "Used Tor as a backend to route all my Android traffic through Tor for max protection. Dead because I don't trust Tor anymore, official Tor VPN is available now anyway, and it wasn't perfect enough.",
    causeOfDeath: "Don't trust Tor anymore, official Tor VPN exists & wasn't perfect enough",
  },
  {
    id: 'n-hub',
    index: 14,
    name: 'N Hub',
    creator: 'me',
    status: 'dead',
    platform: 'Android · Nostr · I2P · FIPS',
    tagline:
      'Nostr signing & payments app with chess, songs, profile, FIPS, I2P, and relay management.',
    description:
      "A Nostr Android app mainly for signing and payments, with other stuff like chess, songs, profile, FIPS, I2P, relay management, etc... Dead because I discovered Reticulum and Nostr isn't perfect enough.",
    causeOfDeath: "Discovered Reticulum and Nostr isn't perfect enough",
  },

  // Made by Both — Dead (4)
  {
    id: 'ai-waifu-tui',
    index: 15,
    name: 'AI Waifu TUI',
    creator: 'both',
    status: 'dead',
    platform: 'Terminal · GGUF',
    tagline: 'A TUI for running GGUF uncensored NSFW text models for waifu talks.',
    description:
      "A TUI for running GGUF uncensored NSFW text models for waifu talks. It was an experiment—I'm not a freak, I just wanted to see the capabilities of uncensored models. Dead because my hardware isn't good enough to own my own waifu. It would be funny to lick Gemini's USB Type-C port—got it? (Type-C port is pussy) electric pussy.",
    causeOfDeath: "Hardware isn't good enough to own my own waifu",
  },
  {
    id: 'coding-tool',
    index: 16,
    name: 'Coding Tool',
    creator: 'both',
    status: 'dead',
    platform: 'Docker · Web Agent',
    tagline:
      'Password-protected web interface to a Docker AI agent with MCP, skills, personas, and filesystem tools.',
    description:
      'I built a tool that connected an agent running in Docker through the web and gave me a web interface for running commands, installing new models, browsing and editing the filesystem, etc... from anywhere, password-protected so I could chat with my AI, with MCP, skills, personas, etc... Again, because of hardware, the AI was too slow and too dumb to use any tool, let alone the environment. Dead because I was angry.',
    causeOfDeath: 'AI too slow & dumb on available hardware; dead because I was angry',
  },
  {
    id: 'a-claw',
    index: 17,
    name: 'A Claw',
    creator: 'both',
    status: 'dead',
    platform: 'Android · GGUF · Reticulum',
    tagline:
      'Pocket-claw style Android agent with Accessibility control and multi-AI Reticulum groups.',
    description:
      'An Android-based pocket-claw style app using GGUF models with skills, personas, roleplay, MCP, etc..., accessing the device via Android Accessibility and talking to other AIs by creating a group and working on a project through a Reticulum shared instance—passing small tasks to each other on an Android device to build big projects. Dead because smart models are too heavy and there were issues on our side with the RNS implementation; I was exhausted so I deleted it.',
    causeOfDeath: 'Smart models too heavy, RNS implementation issues & exhaustion',
  },
  {
    id: 'h-hub',
    index: 18,
    name: 'H Hub',
    creator: 'both',
    status: 'dead',
    platform: 'Android · Reticulum · Prns',
    tagline: 'An Android-based Reticulum app using Prns as the backend that had everything.',
    description:
      'An Android-based Reticulum app using Prns as the backend that had everything—all the tools and software in it. Dead because I was getting overwhelmed by life.',
    causeOfDeath: 'Overwhelmed by life',
  },
];

export const INITIAL_FAQS: FaqItem[] = [
  {
    id: 'why-ai',
    question: 'Why do I use AI for projects?',
    answer:
      "Honestly, seeing that stuff which takes days or months to complete can be done within 48 hours makes me feel very sad in a sense I can't explain. If I don't use AI I feel sad—I can do it myself for sure, but once you know AI can do it faster and better, doing it manually feels sad because now it's a waste of time, and you never know when you die—so why waste time doing this when I can do other stuff?",
  },
  {
    id: 'best-language',
    question: 'Best programming language?',
    answer:
      "For me, it's Kotlin—it has everything, can run everywhere, and has first-class support on Android (which runs everywhere). For AI, it's Rust, because that's the one they've interacted with the most.",
  },
];

export interface ProjectFilterOptions {
  creator: CreatorGroup | 'all';
  status: ProjectStatus | 'all';
  query: string;
}

export function filterProjects(
  projects: readonly ProjectItem[],
  options: ProjectFilterOptions,
): ProjectItem[] {
  const q = options.query.trim().toLowerCase();
  return projects.filter((project) => {
    if (options.creator !== 'all' && project.creator !== options.creator) {
      return false;
    }
    if (options.status !== 'all' && project.status !== options.status) {
      return false;
    }
    if (q.length > 0) {
      const haystack = `${project.name} ${project.platform} ${project.tagline} ${project.description} ${project.causeOfDeath ?? ''}`.toLowerCase();
      return haystack.includes(q);
    }
    return true;
  });
}

export interface ProjectStats {
  total: number;
  alive: number;
  dead: number;
  byCreator: Record<CreatorGroup, { total: number; alive: number; dead: number }>;
}

export function computeProjectStats(projects: readonly ProjectItem[]): ProjectStats {
  const byCreator: ProjectStats['byCreator'] = {
    ai: { total: 0, alive: 0, dead: 0 },
    me: { total: 0, alive: 0, dead: 0 },
    both: { total: 0, alive: 0, dead: 0 },
  };
  let alive = 0;
  let dead = 0;

  for (const p of projects) {
    byCreator[p.creator].total += 1;
    if (p.status === 'alive') {
      alive += 1;
      byCreator[p.creator].alive += 1;
    } else {
      dead += 1;
      byCreator[p.creator].dead += 1;
    }
  }

  return {
    total: projects.length,
    alive,
    dead,
    byCreator,
  };
}
