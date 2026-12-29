const GITHUB = 'https://github.com/khansshayan';

export const PROFILE = {
  name: 'Shayan Khan',
  location: 'New Delhi, India',
  email: 'shayanyousufzaiwork@gmail.com',
  socials: [
    { label: 'GitHub', url: GITHUB },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/shayan-khan-74b156399/' },
    { label: 'X', url: 'https://x.com/shxyxnv' },
  ],
};

export const HIVE_URL = 'https://gethive.pages.dev';

// The four roles in Agent Hive. Wording follows gethive.pages.dev.
export const SQUAD = [
  { id: 'orchestrator', name: 'Orchestrator', color: '#ffc21a', job: 'Plans the work and hands it on.', busy: 'Splitting the task into parts' },
  { id: 'architect', name: 'Architect', color: '#4d9bff', job: 'Turns the goal into a spec.', busy: 'Writing the spec' },
  { id: 'executioner', name: 'Executioner', color: '#ff7a59', job: 'Edits code on its own branch.', busy: 'Building it on a separate branch' },
  { id: 'reviewer', name: 'Reviewer', color: '#2fc98f', job: 'Reads the diff, changes nothing.', busy: 'Reading every line of the diff' },
];

export const LORE = [
  {
    when: 'Now', color: '#ffc21a', title: 'Founder of Hive',
    text: 'Building a desktop app that runs coding agents as a team on your own repository. It is in final testing for Mac, Windows and Linux.',
  },
  {
    when: '2025 to 2029', color: '#8fc4ff', title: 'Computer science at Jamia Hamdard University',
    text: 'A B.S. in New Delhi: algorithms, systems and machine learning, put to work in real AI products.',
  },
  {
    when: 'Applied AI', color: '#ff9ecb', title: 'Voice assistants, local models and guardrails',
    text: 'Python, FastAPI, Kotlin, the Gemini API, Ollama and SQLite. Models suggest, plain code decides.',
  },
  {
    when: 'Web craft', color: '#7fe0b8', title: 'Designer websites that move',
    text: 'React, Three.js and Framer Motion, with a soft spot for typography and custom shaders. You are standing in one.',
  },
];

export const WORK = [
  {
    slug: 'hayz', name: 'Hayz', color: '#ff8a6b', shape: 'phones',
    line: 'A free voice assistant for Android and iPhone. Say \u201cHey Z\u201d and Hayz sets the alarm, reads a photo or gets the message ready. Your phone always asks before anything happens.',
    stack: ['Kotlin', 'SwiftUI', 'FastAPI', 'Gemini'],
    links: [
      { label: 'Get Hayz', url: 'https://hayzai.pages.dev/#download' },
      { label: 'See the code', url: `${GITHUB}/Hayz` },
    ],
    features: [
      'Hands-free \u201cHey Z\u201d wake phrase, detected on the phone itself.',
      'Ask out loud, decide with a tap: alarms, timers, reminders, notes, calendar events and directions.',
      'Ask about a photo: point the camera at a label, sign or bill and ask what it says.',
      'Messages ready to send: Hayz drafts the SMS or WhatsApp text, you read it and tap Send.',
      'Speaks your language: English, Hindi, Urdu, Hinglish and Arabic, slang included.',
      'Works offline first: a built-in command list on the phone handles common requests before anything is sent.',
      'Private by design: notes, reminders, chats and memories are saved only on the phone.',
      'Sign in with Google or email; free, with 50 AI messages per person per day.',
    ],
    details: [
      'Native Kotlin Android app and SwiftUI iPhone app, with a FastAPI backend and a Cloudflare Worker online server.',
      'Gemini tool execution with structured tool validation, device pairing and rate limiting.',
      'Firebase Authentication for accounts; the app and server never see a password.',
      'A Cloudflare Pages download page with an Android APK and an iPhone install file, rebuilt from GitHub on every change.',
    ],
    shots: [
      { src: './images/projects/hayz-1.jpg', alt: 'Hayz download page: Say Hey Z, Hayz is listening' },
      { src: './images/projects/hayz-2.jpg', alt: 'Hayz suggesting a reminder with a Set reminder button' },
      { src: './images/projects/hayz-3.jpg', alt: 'Hayz languages, hands-free mode and install steps' },
    ],
  },
  {
    slug: 'stock-guard', name: 'Stock Guard', color: '#86d9ff', shape: 'screens',
    line: 'Offline-first pharmacy stock and recall auditor. A small local model reads the notices, and deterministic code makes every decision.',
    stack: ['Python', 'Ollama', 'llama3.2'],
    links: [{ label: 'See the code', url: `${GITHUB}/Stock-guard` }],
    details: [
      'Runs 100% locally via Ollama (llama3.2) so sensitive stock data never leaves the PC.',
      'Strict code guardrails verify every batch number, expiry bucket, and supplier return.',
      'Includes automated evaluation benchmarks and zero external Python dependencies.',
    ],
    shots: [
      { src: './images/projects/stockguard-1.jpg', alt: 'Stock Guard results report' },
      { src: './images/projects/stockguard-2.jpg', alt: 'Stock Guard reorder list in dark mode' },
    ],
  },
];

export const SKILL_GROUPS = [
  { title: 'Applied AI', color: '#ff7a59', items: ['Local LLMs (Ollama)', 'Gemini API', 'Agents and tool use', 'Deterministic guardrails', 'Evaluation benchmarks'] },
  { title: 'Engineering', color: '#4d9bff', items: ['Python', 'FastAPI', 'Kotlin for Android', 'SQLite', 'JavaScript'] },
  { title: 'Web and design', color: '#ff9ecb', items: ['React', 'Framer Motion', 'Figma', 'Typography', 'Motion design'] },
  { title: '3D and creative code', color: '#2fc98f', items: ['Three.js', 'React Three Fiber', 'GLSL shaders', 'Postprocessing'] },
];
