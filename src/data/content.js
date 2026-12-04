export const NAV_ITEMS = [
  ["home", "Home"],
  ["about", "About"],
  ["skills", "Skills"],
  ["learning", "Learning"],
  ["projects", "Projects"],
  ["contact", "Contact"],
];

export const HERO_MARQUEE = [
  "c & c++",
  "oop",
  "data structures",
  "web development",
  "problem solving",
];

export const ABOUT_TAGS = [
  "Kaithal, Haryana",
  "BCA graduate · 2025",
  "MCA · 2025 – present",
  "Quick learner",
];

export const EDUCATION = [
  {
    period: "2025 – Present",
    degree: "Master of Computer Application (MCA)",
    institute: "Kurukshetra University (KUK), Online Mode",
  },
  {
    period: "2022 – 2025",
    degree: "Bachelor of Computer Application (BCA)",
    institute: "CH. Ishwar Singh Kanya Mahavidalya, Pundri, Kaithal",
  },
];

export const SKILL_GROUPS = [
  {
    name: "Programming Languages",
    note: "Languages I build with",
    skills: ["C", "C++", "HTML", "CSS", "JavaScript", "Python"],
  },
  {
    name: "Tools & Technologies",
    note: "My everyday workflow",
    skills: [
      "Git",
      "VS Code",
      "ChatGPT",
      "Claude",
      "OpenCode",
      "Replit",
      "Vercel",
      "Node.js",
      "React",
    ],
  },
  {
    name: "Concepts",
    note: "Core CS foundations",
    skills: ["OOP", "Data Structures"],
  },
  {
    name: "Operating Systems",
    note: "Where I work",
    skills: ["Windows", "Linux"],
  },
];

export const SOFT_SKILLS = [
  "Strong problem-solving",
  "Quick learner",
  "Communication & teamwork",
  "Attention to detail",
  "Hardworking & reliable",
];

export const STATS = [
  ["2", "projects built & deployed online"],
  ["3", "professional training programs completed"],
  ["2", "degrees: BCA done, MCA in progress"],
];

export const TRAINING = [
  {
    title: "C & C++ Training Program",
    org: "HARTRON Skill Centre, Panchkula",
    points: [
      "Fundamentals and advanced concepts in C and C++",
      "Small projects: file handling, OOP and data structures",
      "Practised problem-solving and logical building",
    ],
  },
  {
    title: "NIELIT Government Course",
    org: "ZED-KING Institute, Kaithal",
    points: [
      "Basic knowledge of computers",
      "Basics of HTML, CSS, JavaScript",
      "Python and IoT",
    ],
  },
  {
    title: "Digital Marketing with AI",
    org: "ZED-KING Institute, Kaithal",
    points: [
      "Using AI tools to plan and optimise campaigns",
      "Content creation and audience targeting with AI",
      "SEO and social media marketing fundamentals",
    ],
  },
];

export const PROJECTS = [
  {
    name: "Burger Rush",
    type: "Web-Based Game",
    image: "/img/burger-rush-game.jpeg",
    url: "https://burger-rush-1.ai.studio",
    label: "burger-rush-1.ai.studio",
    // Source: Burger_Rush_Blog (PDF) — wording kept verbatim.
    desc: "How I built a fast-paced browser game using Google AI Studio",
    playLabel: "Play the game",
    githubLabel: "GitHub repo",
    github: "https://github.com/urvashisaini0723-cpu/Burger-Rush-",
    builtWith: "Google AI Studio, HTML, CSS, JavaScript",
    goal:
      "I wanted to build a small, fun game that runs directly in the browser, with no download or install. The idea was simple: ingredients fall from the top, the player catches them in the right order to build a burger, dodges the wrong foods, and tries to beat their high score. It was also a chance to see how far I could go by building with AI tools.",
    whatIDid: [
      "Wrote the game idea and rules clearly, then gave them as prompts in Google AI Studio.",
      "Built the core loop: falling ingredients, a catching plate, score, and a stacking burger.",
      "Added the ingredient order rule, wrong foods to dodge, and a high score.",
      "Tested the game again and again, then improved the prompts and fixed what felt wrong.",
      "Made it work on mobile screens too, and published the game link.",
    ],
    difficulties: [
      {
        problem:
          "AI did not give the exact result from my first prompt.",
        solution:
          "I wrote smaller, clearer prompts and changed one thing at a time.",
      },
      {
        problem:
          "Game speed and difficulty felt too easy or too hard.",
        solution:
          "I played many rounds and tuned the falling speed and spawn rate.",
      },
      {
        problem:
          "Catching the right ingredient in order was confusing.",
        solution:
          "I made the next required ingredient visible so the player knows what to catch.",
      },
      {
        problem:
          "Controls were awkward on a phone.",
        solution:
          "I tested on mobile and adjusted the touch controls and layout.",
      },
    ],
    learned: [
      "Clear prompts give much better results. Being specific saves time.",
      "A game needs a lot of testing. Small changes in speed or rules change how it feels.",
      "AI is a good helper, but I still need to understand the code and decide what is right.",
      "Always test on both desktop and mobile.",
    ],
  },
  {
    name: "Fly High Consultancy",
    type: "Website",
    image: "/img/fly-high-consultancy.jpeg",
    url: "https://fly-high-consultancy.vercel.app",
    label: "fly-high-consultancy.vercel.app",
    // Source: Fly_High_Consultancy_Blog (PDF) — wording kept verbatim.
    desc: "How I built a responsive website for a study abroad and visa consultancy",
    playLabel: "Visit the website",
    githubLabel: "GitHub repo",
    github: "https://github.com/urvashisaini0723-cpu/fly-high-consultancy",
    builtWith: "Web development, GitHub (code), Vercel (hosting)",
    goal:
      "Fly High Consultancy is a study abroad and visa consultancy in Pehowa. It helps students and families with study, tourist and spouse visas for Canada, Australia, the UK, the USA, New Zealand and Europe, along with IELTS/PTE preparation and interview guidance. My goal was a clean, fast website that explains these services clearly, works on a phone, and makes it easy to ask for a free consultation.",
    whatIDid: [
      "Listed the services, countries and visitor questions, and planned the sections around them.",
      "Designed a clean, responsive layout for mobile and desktop.",
      "Added SEO basics: a clear page title, meta description with local keywords (Pehowa), and a canonical link.",
      "Added a social share preview image (1200 x 630) so the link looks good when shared.",
      "Uploaded the code to GitHub and deployed the website on Vercel.",
    ],
    difficulties: [
      {
        problem:
          "Many services and countries could make the page look crowded.",
        solution:
          "I grouped them into clear sections with short text.",
      },
      {
        problem:
          "Most visitors would open the website on a phone.",
        solution:
          "I tested small screens and adjusted the layout.",
      },
      {
        problem:
          "The website needed to appear in local searches.",
        solution:
          "I wrote the title and description with the service and the city name.",
      },
      {
        problem:
          "The shared link looked plain on WhatsApp and social media.",
        solution:
          "I added an Open Graph title, description and image.",
      },
    ],
    learned: [
      "Start from the visitor: what services, which countries, and how to contact.",
      "SEO basics like title and description matter a lot for a local business.",
      "Design for mobile first, because most visitors use phones.",
      "GitHub with Vercel makes updating a live website quick and simple.",
    ],
  },
];

export const BLOG_POSTS = [
  {
    id: "burger-rush-blog",
    title: "Burger Rush: How I Built a Browser Game with AI",
    cover: "/img/burger-rush-game.jpeg",
    type: "Game Development",
    date: "30 Nov 2026",
    desc: "Google AI Studio me bana ek fast-paced burger game.",
    goal:
      "I wanted to build a small, fun game that runs directly in the browser, with no download or install. The idea was simple: ingredients fall from the top, the player catches them in the right order to build a burger, dodges the wrong foods, and tries to beat their high score. It was also a chance to see how far I could go by building with AI tools.",
    instructions: [
      "Wrote the game idea and rules clearly, then gave them as prompts in Google AI Studio.",
      "Built the core loop: falling ingredients, a catching plate, score, and a stacking burger.",
      "Added the ingredient order rule, wrong foods to dodge, and a high score.",
      "Tested the game again and again, then improved the prompts and fixed what felt wrong.",
      "Made it work on mobile screens too, and published the game link.",
    ],
    difficulties: [
      {
        problem:
          "AI did not give the exact result from my first prompt.",
        solution:
          "I wrote smaller, clearer prompts and changed one thing at a time.",
      },
      {
        problem:
          "Game speed and difficulty felt too easy or too hard.",
        solution:
          "I played many rounds and tuned the falling speed and spawn rate.",
      },
      {
        problem:
          "Catching the right ingredient in order was confusing.",
        solution:
          "I made the next required ingredient visible so the player knows what to catch.",
      },
      {
        problem: "Controls were awkward on a phone.",
        solution:
          "I tested on mobile and adjusted the touch controls and layout.",
      },
    ],
    learnings: [
      "Clear prompts give much better results. Being specific saves time.",
      "A game needs a lot of testing. Small changes in speed or rules change how it feels.",
      "AI is a good helper, but I still need to understand the code and decide what is right.",
      "Always test on both desktop and mobile.",
    ],
    builtWith: "Google AI Studio, HTML, CSS, JavaScript",
    links: [
      {
        label: "Play the game",
        url: "https://burger-rush-1.ai.studio",
      },
      {
        label: "View code on GitHub",
        url: "https://github.com/urvashisaini0723-cpu/Burger-Rush-",
      },
    ],
  },
  {
    id: "fly-high-consultancy",
    title: "Fly High Consultancy",
    cover: "/img/fly-high-consultancy.jpeg",
    type: "Website",
    date: "02 Dec 2026",
    desc: "A responsive consultancy website designed and deployed on Vercel.",
    goal:
      "To build a clean and mobile-friendly consultancy website where clients can easily get in touch.",
    instructions: [
      "Planned the website layout and design.",
      "Built the frontend using HTML, CSS, and JavaScript.",
      "Added responsive design so it looks good on mobile too.",
      "Deployed on Vercel and generated the live link.",
    ],
    difficulties: [
      {
        problem: "Layout was not displaying correctly on mobile screens.",
        solution: "Fixed the layout using media queries and flexbox.",
      },
      {
        problem: "Images were taking too long to load.",
        solution: "Optimized image sizes and added lazy loading.",
      },
    ],
    learnings: [
      "Responsive design is important for every website.",
      "Testing should be done on both mobile and desktop before deployment.",
      "Image optimization improves website speed.",
    ],
    builtWith: "HTML, CSS, JavaScript, Vercel",
    links: [
      {
        label: "Live Website",
        url: "https://fly-high-consultancy.vercel.app",
      },
      {
        label: "View code on GitHub",
        url: "https://github.com/urvashisaini0723-cpu/fly-high-consultancy",
      },
    ],
  },
];

export const CONTACT = {
  email: "urvashisaini0723@gmail.com",
  location: "Kaithal, Haryana",
  github: "https://github.com/urvashisaini0723-cpu",
  githubLabel: "github.com/urvashisaini0723-cpu",
  linkedin: "https://www.linkedin.com/in/urvashi-saini-241798375/",
  linkedinLabel: "linkedin.com/in/urvashi-saini-241798375",
};

export const CONTACT_LINKS = [
  {
    label: "Email",
    value: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
    icon: "mail",
  },
  {
    label: "GitHub",
    value: CONTACT.githubLabel,
    href: CONTACT.github,
    icon: "github",
    external: true,
  },
  {
    label: "LinkedIn",
    value: CONTACT.linkedinLabel,
    href: CONTACT.linkedin,
    icon: "linkedin",
    external: true,
  },
  {
    label: "Location",
    value: CONTACT.location,
    href: null,
    icon: "location",
  },
];

export const THEME = {
  canvas: "oklch(97% 0.005 68)",
  ink: "oklch(20% 0.015 347)",
  accent: "oklch(60% 0.077 356)",
  accentDeep: "oklch(30% 0.07 359)",
  accentSoft: "oklch(92% 0.02 356)",
};

