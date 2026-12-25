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

export const AGENT_PROFILE = {
  codename: 'Agent.69',
  iconPath: './assets/aistudio/ic_launcher_a70b9595.png',
  manifesto:
    'I am Agent.69 and this is my personal website. Here I keep the history of my projects and stuff, so look around. Always thriving for perfection — nothing is more important in life than perfection. Perfection is the key to sex. I love perfection; I wonder when I am gonna get my perfect woman.',
  shortBio:
    'Builder of I2P tools, Reticulum experiments, local AI runtimes, and raw terminal madness — archived across AI-built, solo-built, and co-built eras.',
} as const;

export const CREATOR_LABELS: Record<CreatorGroup, string> = {
  ai: 'Made by AI',
  me: 'Made by Me',
  both: 'Made by Both',
};

export const INITIAL_PROJECTS: ProjectItem[] = [
  // 01. Made by AI — Dead
  {
    id: 'i2pk',
    index: 1,
    name: 'i2pk',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Kotlin',
    tagline: 'I2P Android router written in Kotlin from scratch with an easy-to-use UI.',
    description:
      'An I2P Android router written in Kotlin from scratch with an easy-to-use UI. Dead because i2pd got a good enough UI now (I think its version 3.0.0, idk I forgot), and I2P is not perfect enough for privacy — so because it was not perfect I decided to use compute somewhere else.',
    causeOfDeath: 'i2pd shipped a decent UI & I2P privacy was not perfect enough',
  },
  {
    id: 'no-browser',
    index: 2,
    name: 'No Browser',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Reticulum',
    tagline: 'A NomadNet-based Reticulum Android browser.',
    description:
      'A NomadNet-based Reticulum Android browser. Dead because working on better stuff.',
    causeOfDeath: 'Moved on to better stuff',
  },
  {
    id: 'eai',
    index: 3,
    name: 'EAI',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · LiteRT & GGUF',
    tagline: 'All-in-one Android AI app with LiteRT, GGUF, Hugging Face, vision, talk, image, and voice.',
    description:
      'It was an Android-based all-in-one AI app — every famous tech, every famous library like LiteRT and GGUF and others with Hugging Face integration and everything: vision, talk, image, voice, everything. Dead because of shit hardware, and I mainly made it for image-to-image, but the library for image-to-image models was not available on Android.',
    causeOfDeath: 'Shit hardware & missing Android image-to-image library',
  },
  {
    id: 'lite-ai',
    index: 4,
    name: 'Lite AI',
    creator: 'ai',
    status: 'dead',
    platform: 'Android · Edge AI',
    tagline: 'Custom local 2B/4B edge AI runner with both thinking mode and custom skills working together.',
    description:
      'After seeing that Google Edge AI Gallery app can run 2B and 4B models on my device, but seeing how shit they configured the app — like if I use skills I have no thinking and vice versa type problems, and without thinking models were not using my custom-made skills properly — so I made my own version with thinking and all the other stuff. Every time I fixed one problem another one popped up, so I got frustrated and decided to end it. I was going to use it for asking Hindi numbers into English because I wanted to counter that "have you gone to school" bullshit — yes I have gone to school, retard, but if I don\'t leave my fucking room and talk to people to learn Hindi numbers automatically, and it\'s not getting used in my day-to-day life unlike you, why will it stay in my fucking mind? Besides, if you so much care about Hindi, why don\'t you put your Android\'s language to Hindi or make every company write Rupees in Hindi, bitch — first make these happen, then talk.',
    causeOfDeath: 'Endless bug whack-a-mole while fixing thinking + skills',
  },
  {
    id: 'skills-website',
    index: 5,
    name: 'Skills Website',
    creator: 'ai',
    status: 'dead',
    platform: 'Web · Gemma LiteRT',
    tagline: 'Dedicated website for Gemma LiteRT skills.',
    description:
      'It was the website for Gemma LiteRT skills, but they don\'t work properly with the model, so deleted.',
    causeOfDeath: 'Skills failed to trigger reliably with the model',
  },

  // 01. Made by AI — Alive
  {
    id: 'personal-website',
    index: 6,
    name: 'Personal Website',
    creator: 'ai',
    status: 'alive',
    platform: 'Web · GitHub Pages',
    tagline: 'This exact Cyberpunk Edgerunner archive & 3D observatory.',
    description:
      'The website you are looking at right now. I was gonna make it myself, but web is not perfect enough to give my time.',
  },
  {
    id: 'i2p-browser',
    index: 7,
    name: 'i2p Browser',
    creator: 'ai',
    status: 'alive',
    platform: 'Android · I2P',
    tagline: 'An as-tight-as-a-pussy secure Android browser built strictly for I2P.',
    description:
      'An as-tight-as-a-pussy secure Android browser for I2P like Tor Browser, because fuckers can\'t create a simple browser and instead you have to use some shitty F-Droid browser and then do this and that — it\'s frustrating.',
  },
  {
    id: 'freesurf',
    index: 8,
    name: 'Freesurf',
    creator: 'ai',
    status: 'alive',
    platform: 'Android · Freenet',
    tagline: 'A new Freenet browser for Android for surfing the net.',
    description: 'A (new Freenet) browser for Android for surfing the net.',
  },
  {
    id: 'rc',
    index: 9,
    name: 'RC',
    creator: 'ai',
    status: 'alive',
    platform: 'Android · Multi-Protocol',
    tagline: 'Universal Android remote controller: TV, gamepad, drone, remote desktop, IR, casting, MPV, and torrents.',
    description:
      'An Android remote controller for controlling TV. It started as a TV controller, but soon added gamepad, drone controller, remote desktop, IR blaster, touchpad and trackpad for controlling desktop, casting (FCast and 3 others), file manager, MPV, I2P and normal torrenting, etc... and more stuff is on the way.',
  },

  // 02. Made by Me — Dead
  {
    id: 'calculator-website',
    index: 10,
    name: 'Calculator in a Website',
    creator: 'me',
    status: 'dead',
    platform: 'Web · First Program',
    tagline: 'The first full program I ever wrote.',
    description:
      'It was the first program I ever wrote fully — proud moment. Dead because I lost the files.',
    causeOfDeath: 'Lost the files',
  },
  {
    id: 'hacker-scripts',
    index: 11,
    name: 'Scripts in My Hacker Phase',
    creator: 'me',
    status: 'dead',
    platform: 'Linux · Parrot OS · Python',
    tagline: 'Python script collection forged during my first Parrot OS install.',
    description:
      'When I first installed Linux, which was Parrot OS, I wrote many Python scripts. Dead because I lost the files.',
    causeOfDeath: 'Lost the files',
  },
  {
    id: 'text-based-game',
    index: 12,
    name: 'Text-Based Game',
    creator: 'me',
    status: 'dead',
    platform: 'CLI · Interactive Fiction',
    tagline: 'Branching narrative where every choice led to extreme gore or detailed NSFW endings.',
    description:
      'I made a text-based game where every decision gave you either the most gore ending or the most NSFW ending (written in detail). The stuff I wrote when I am in flow is crazy — like I don\'t think anyone can write what I write. Dead because I lost the files.',
    causeOfDeath: 'Lost the files',
  },
  {
    id: 't-hub',
    index: 13,
    name: 'T Hub',
    creator: 'me',
    status: 'dead',
    platform: 'Android · Tor Backend',
    tagline: 'System-wide Tor traffic router for Android.',
    description:
      'Using Tor as backend to route all my Android traffic through Tor for max protection. Dead because I don\'t trust Tor anymore, Tor VPN is now available officially, and also not perfect enough.',
    causeOfDeath: 'Lost trust in Tor & official Tor VPN launched',
  },
  {
    id: 'n-hub',
    index: 14,
    name: 'N Hub',
    creator: 'me',
    status: 'dead',
    platform: 'Android · Nostr & I2P',
    tagline: 'Nostr signing & payments app packed with chess, songs, profile, Fisp, I2P, and relay management.',
    description:
      'A Nostr mainly signing and payment Android app with other stuff like chess, songs, profile, Fisp, I2P, relay management, etc... Dead because I discovered Reticulum and Nostr wasn\'t perfect enough.',
    causeOfDeath: 'Discovered Reticulum; Nostr wasn\'t perfect enough',
  },

  // 03. Made by Both — Dead
  {
    id: 'ai-waifu-tui',
    index: 15,
    name: 'AI Waifu TUI',
    creator: 'both',
    status: 'dead',
    platform: 'Terminal · GGUF',
    tagline: 'Terminal UI for uncensored NSFW GGUF models and waifu conversations.',
    description:
      'A TUI for running GGUF uncensored NSFW text models for waifu talks. It was an experiment — I am not a freak, just wanted to see the capability of the uncensored models. Dead because my hardware is not good enough to own my own waifu. It would be funny to lick Gemini\'s USB Type-C port, got it (Type-C port is pussy) — electric pussy.',
    causeOfDeath: 'Hardware not strong enough to host my own waifu',
  },
  {
    id: 'coding-tool',
    index: 16,
    name: 'Coding Tool',
    creator: 'both',
    status: 'dead',
    platform: 'Docker · Web Agent',
    tagline: 'Web interface into a containerized AI agent with filesystem editing, model installs, MCP, skills, and persona.',
    description:
      'I built a tool which connected the tool running the agent in Docker through web and showed me a web interface for giving commands, installing new models, browsing and editing the filesystem, etc... from anywhere — put password and chat with my AI. It also had stuff like MCP, skills, persona, etc... but again because of hardware AI was too slow and too dumb to use any tool let alone the environment. Dead because I was angry.',
    causeOfDeath: 'Slow hardware & angry at tool-calling failures',
  },
  {
    id: 'a-claw',
    index: 17,
    name: 'A Claw',
    creator: 'both',
    status: 'dead',
    platform: 'Android · GGUF · Reticulum',
    tagline: 'Pocket Claw-like Android agent with Accessibility control and multi-AI Reticulum swarming.',
    description:
      'An Android-based Pocket Claw-like app using GGUF models with skills, persona, roleplay, MCP, etc... accessing the device using Android Accessibility and also talking to other AIs by creating a group and working on a project while talking through a Reticulum shared instance — passing small work to each other on an Android device to create big projects. Dead because smart models are too heavy and there was some problem on our side in the RNS implementation. I was exhausted so I just deleted it.',
    causeOfDeath: 'Heavy models, RNS bug & pure exhaustion',
  },
  {
    id: 'h-hub',
    index: 18,
    name: 'H Hub',
    creator: 'both',
    status: 'dead',
    platform: 'Android · Reticulum · PRNS',
    tagline: 'All-in-one Android Reticulum super-app built on PRNS.',
    description:
      'An Android-based Reticulum app using PRNS as backend that had everything — all the tools and software in it. Dead because I was getting overwhelmed by life.',
    causeOfDeath: 'Overwhelmed by life',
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
