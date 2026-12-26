/** Single source of truth for the portfolio content. Components only read from here. */

export const profile = {
  name: "Omar Bahaa",
  role: "Full stack and AI engineer",
  study: "Computer science student",
  status: "Open to internships, junior roles and freelance",
  location: "Egypt",
  workMode: "Remote or on site",
  email: "omarbahaa013@gmail.com",
  github: "https://github.com/OmarBahaa1",
  linkedin: "https://www.linkedin.com/in/omar-bahaa-5ab173351",
  replyTime: "Usually the same day",
  /** Drop the PDF in /public and set e.g. "/omar-bahaa-cv.pdf". Buttons appear once it is set. */
  cv: null as string | null,
};

export const mailto = `mailto:${profile.email}?subject=${encodeURIComponent("Opportunity for Omar Bahaa")}`;

/** The opening sentence. Parts with a "filter" are live: they filter the index. */
export const hero = {
  sentence: [
    { text: "I build " },
    { text: "web apps", filter: "fullstack" },
    { text: " and " },
    { text: "AI systems", filter: "ai" },
    { text: " that are correct by construction. Next, I chair " },
    { text: "IEEE SIGHT", filter: "ieee" },
    { text: "." },
  ] as { text: string; filter?: Filter }[],
};

/** Qur'an, Taha 20:114. Keep the Arabic exactly as written, diacritics included. */
export const verse = {
  arabic: "﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾",
  translation: "And say: My Lord, increase me in knowledge.",
  source: "Taha 20:114",
};

export type Filter = "all" | "ai" | "fullstack" | "ieee";

/** The index: every project and IEEE role in one list. "note" is read out when a filter is chosen. */
export const index = {
  title: "Work and leadership",
  projects: "Projects",
  ieee: "IEEE journey",
  filters: [
    { id: "all", label: "All", note: "Projects I built and the IEEE roles I hold. Open any line for the story." },
    { id: "ai", label: "AI", note: "Models I trained, measured and put in front of people." },
    { id: "fullstack", label: "Full-Stack", note: "Working systems, from the data layer to the screen." },
    { id: "ieee", label: "IEEE/Events", note: "My second year in IEEE, moving from building robots to leading a humanitarian technology group." },
  ] as { id: Filter; label: string; note: string }[],
};

export type ProjectId = "sarlock" | "asl" | "bloodbank" | "campus" | "diabetes";

export type Project = {
  id: ProjectId;
  /** What a recruiter should remember, in one line */
  line: string;
  tags: Filter[];
  title: string;
  context: string;
  role: string;
  problem: string;
  /** Architecture and solution, one idea per entry. */
  solution: string[];
  metrics: { value: string; label: string }[];
  stack: string[];
  imageAlt: string;
  repo: string;
  live: string | null;
  liveLabel?: string;
};

export const projects: Project[] = [
  {
    id: "sarlock",
    line: "A radar detective game on real NASA and ISRO data",
    tags: ["fullstack"],
    title: "SARlock",
    context: "NASA Space Apps 2026",
    role: "Team project. I built the radar data pipeline at the hackathon, then rebuilt the app into the current game.",
    problem: "Floods arrive under cloud and wildfires hide under smoke, so ordinary satellite cameras often see nothing. Radar sees through both, but its images are easy to misread.",
    solution: [
      "A browser game that hands you the evidence first. Compare two NASA and ISRO radar passes, mark what changed, name the cause, then see what the radar can and cannot prove.",
      "One Python tool searches, fetches, builds, checks and publishes a case, streaming only the area it needs. Your marker is scored against a change zone measured from the data.",
      "The app is plain ES modules with a MapLibre globe. Three.js loads only when a 3D scene opens.",
    ],
    metrics: [
      { value: "5", label: "real cases, plus a bonus" },
      { value: "5", label: "step data pipeline" },
      { value: "0", label: "build steps in the app" },
    ],
    stack: ["JavaScript", "Three.js", "MapLibre GL", "Python", "NumPy", "SciPy", "h5py", "NISAR L2 GCOV"],
    imageAlt: "SARlock mission map: a dark blue globe with targets in Russia, Canada, the USA and France, beside a list of five cases to solve",
    repo: "https://github.com/OmarBahaa1/SARlock",
    live: "https://sarlock.vercel.app",
    liveLabel: "Play it",
  },
  {
    id: "asl",
    line: "1st place at the IEEE AI & CV Camp, 96.2% mAP50",
    tags: ["ai"],
    title: "ASL real time translator",
    context: "1st place, IEEE AI & CV Camp",
    role: "Solo build",
    problem: "Webcams blur while a hand moves between signs, so a plain detector flickers and types the same letter twice.",
    solution: [
      "A YOLOv8 model I trained on a custom dataset reads the alphabet live. A letter locks only after 15 consecutive frames above 0.65 confidence.",
    ],
    metrics: [
      { value: "96.2%", label: "mAP50" },
      { value: "92.8%", label: "precision" },
      { value: "88.7%", label: "recall" },
    ],
    stack: ["YOLOv8", "PyTorch", "OpenCV", "Tkinter"],
    imageAlt: "The translator reading a hand sign from a webcam, with a detection box at 93% and the text typed so far below",
    repo: "https://github.com/OmarBahaa1/ASL-RealTime-Translator",
    live: null,
  },
  {
    id: "bloodbank",
    line: "Safety rules enforced from donation to hospital",
    tags: ["fullstack"],
    title: "Blood bank management system",
    context: "Full stack and database design",
    role: "Team lead",
    problem: "A blood bank serving several hospitals cannot let an unscreened, expired or incompatible bag reach a patient.",
    solution: [
      "Every bag starts in quarantine and is released only after four screening tests. The MySQL rules are mirrored in Python transactions, so they also hold on TiDB Cloud, which has no triggers.",
    ],
    metrics: [
      { value: "10", label: "tables" },
      { value: "7", label: "triggers" },
      { value: "4", label: "screening tests per bag" },
    ],
    stack: ["Python", "Flask", "MySQL 8", "TiDB Cloud"],
    imageAlt: "Arabic staff dashboard with available stock per blood type, a shortage alert and open hospital requests",
    repo: "https://github.com/OmarBahaa1/blood-bank-system",
    live: "https://blood-bank-system-ten-eta.vercel.app",
    liveLabel: "Open the app",
  },
  {
    id: "campus",
    line: "Anonymous student check in with a live dashboard",
    tags: ["fullstack"],
    title: "Campus Notes",
    context: "Product and full stack",
    role: "Solo build",
    problem: "Students rarely report what makes university hard, because forms are long and ask who they are.",
    solution: [
      "An anonymous four step check in, in Arabic. The server validates every answer, stores no names or IPs, and signs each dashboard read with a key that expires in 5 minutes.",
    ],
    metrics: [
      { value: "4", label: "steps to answer" },
      { value: "30 s", label: "dashboard refresh" },
      { value: "0", label: "trackers" },
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    imageAlt: "Campus Notes first screen in Arabic, asking what bothers you most at university, with a start button",
    repo: "https://github.com/OmarBahaa1/campus-notes",
    live: "https://campus-notes-red.vercel.app",
    liveLabel: "Open the app",
  },
  {
    id: "diabetes",
    line: "A trained model, measured and online",
    tags: ["ai"],
    title: "Diabetes prediction app",
    context: "Machine learning",
    role: "Solo build",
    problem: "A trained model sitting in a notebook helps nobody.",
    solution: [
      "A Streamlit app that turns eight clinical measurements into an instant prediction from a linear SVM, evaluated on 154 held out records. A learning project, not medical advice.",
    ],
    metrics: [
      { value: "77.3%", label: "test accuracy" },
      { value: "768", label: "records" },
      { value: "8", label: "inputs" },
    ],
    stack: ["Python", "scikit-learn", "NumPy", "Streamlit"],
    imageAlt: "Streamlit form with eight clinical inputs filled in for a sample patient",
    repo: "https://github.com/OmarBahaa1/diabetes-prediction-app",
    live: "https://diabetes-prediction-app-finvtzkxugsne9k2k3jags.streamlit.app/",
    liveLabel: "Open the app",
  },
];

/** Newest first. "album" links a role to its photos. */
export const experience = {
  roles: [
    {
      id: "sight",
      status: "Incoming",
      role: "Chair elect",
      org: "IEEE SIGHT",
      line: "IEEE SIGHT, humanitarian technology",
      orgNote: "Special Interest Group on Humanitarian Technology",
      detail: "Preparing to lead the group, which applies engineering to the needs of local communities.",
      tags: ["Leadership", "Humanitarian tech"],
      album: "sight",
    },
    {
      id: "mega",
      status: "Events",
      role: "Technical Support and Organizer",
      org: "IEEE Mega Events",
      line: "IEEE Mega Events",
      orgNote: null,
      detail: "Helping organize large IEEE events and supporting the technical side.",
      tags: ["Event operations", "Technical support"],
      album: "mega-events",
    },
    {
      id: "robotics",
      status: "Member",
      role: "Robotics Member",
      org: "IEEE Benha Student Branch",
      line: "IEEE Benha Student Branch",
      orgNote: null,
      detail: "Hardware prototyping and embedded Arduino builds, with workshops and team sprints.",
      tags: ["Arduino", "Prototyping"],
      album: "robotics",
    },
  ],
};

/**
 * Photo archive. Drop images into public/images/events/<album>/ and rebuild:
 * they appear by themselves, sorted by file name, and the name becomes the
 * caption ("01-opening-day.jpg" shows "Opening day"). Empty albums show a
 * placeholder card.
 */
export const gallery = {
  title: "From the events",
  empty: "Photos coming soon",
  albums: [
    { id: "mega-events", title: "IEEE Mega Events" },
    { id: "sight", title: "IEEE SIGHT" },
    { id: "robotics", title: "Robotics, IEEE Benha" },
  ],
};

export const about = {
  tools: "Tools",
  recognition: "Recognition",
  title: "Rules in the right place, and numbers you can check.",
  body: "I started on a premedical track at a STEM high school, then moved to software for the same reason: to build things that help people. I use AI tooling to move fast, and I review what it writes.",
};

/** Grouped from what the repositories above actually use. */
export const toolkit = [
  { layer: "Frontend", tools: "TypeScript, React, Next.js, JavaScript, Three.js, Tailwind CSS, Astro" },
  { layer: "Backend and data", tools: "Python, Flask, MySQL, NumPy, SciPy" },
  { layer: "AI and vision", tools: "PyTorch, YOLOv8, OpenCV, scikit-learn" },
  { layer: "Workflow", tools: "Git, Vercel, AI assisted development, LaTeX" },
];

/** "image" is the key of a certificate imported in About.astro. */
export const awards = [
  { result: "1st place", title: "IEEE AI & CV Camp", issuer: "IEEE Benha University Student Branch", year: "2026", image: "cert-ieee-camp" },
  { result: "2× participant", title: "NASA Space Apps Challenge", issuer: "Galactic Problem Solver", year: "2026", image: "cert-space-apps" },
  { result: "90% score", title: "Machine Learning Summer Training, 120 hours", issuer: "NTI and ITIDA", year: "2026", image: "nti-ml-cert" },
];

export const contact = {
  title: "Have a role or a project that needs both ends built?",
  body: "Send the role, the stack and the timeline. I am happy to walk through any repo on a call.",
};
