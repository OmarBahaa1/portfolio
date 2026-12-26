/** Single source of truth for the portfolio content. Components only read from here. */

export const profile = {
  name: "Omar Bahaa",
  role: "Full stack and AI engineer",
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

export const hero = {
  lines: ["I build web apps", "and AI systems", "that are correct", "by construction."],
  lead: "I’m Omar Bahaa, a computer science student who takes software from schema to deployed interface, and from training data to a live model.",
  proof: ["1st place, IEEE AI & CV Camp", "2× NASA Space Apps"],
};

/** The hero relief. Data: SARlock case 01, web/data/case-01-chokwe. */
export const relief = {
  before: { short: "5 Jan", label: "5 January 2026, before the flood" },
  after: { short: "17 Jan", label: "17 January 2026, after the flood" },
  control: "Compare radar passes",
  caption: "Real NISAR radar of the Limpopo valley, Mozambique, from my SARlock project. Height is radar brightness. Red is ground that went dark after the flood.",
  credit: "Data: NASA/ISRO, ASF DAAC",
  alt: "3D relief of a river valley built from two satellite radar passes, with the changed ground marked in red",
};

export type ProjectId = "sarlock" | "asl" | "bloodbank" | "campus" | "diabetes";

export type Project = {
  id: ProjectId;
  title: string;
  context: string;
  role: string;
  summary: string;
  /** What was hard and how it was solved. The first project shows all, the rest show one. */
  highlights: { title: string; detail: string }[];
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
    title: "SARlock",
    context: "NASA Space Apps 2026",
    role: "Team project. I built the radar data pipeline at the hackathon, then rebuilt the app into the current game.",
    summary:
      "A browser game where you investigate real disasters from orbit. Compare two NASA and ISRO radar passes, mark what changed, name the cause, then see what the radar can and cannot prove.",
    highlights: [
      { title: "One pipeline, any place on Earth", detail: "A settings file and one Python tool search, fetch, build, check and publish a case, streaming only the area it needs." },
      { title: "Scored against measured data", detail: "Your marker is graded against a change zone computed from the radar, and every area is shown with its uncertainty range." },
      { title: "3D without a framework", detail: "Plain ES modules with a MapLibre globe, and a Three.js relief that loads only when a 3D scene opens." },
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
    title: "ASL real time translator",
    context: "1st place, IEEE AI & CV Camp",
    role: "Solo build",
    summary: "Turns American Sign Language fingerspelling into text from a webcam, using a YOLOv8 model I trained on a custom dataset.",
    highlights: [
      { title: "No flicker, no double typing", detail: "A letter locks only after 15 consecutive frames above 0.65 confidence." },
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
    title: "Blood bank management system",
    context: "Full stack and database design",
    role: "Team lead",
    summary: "Tracks every blood bag from donation to hospital, and blocks any bag that is unscreened, expired or incompatible.",
    highlights: [
      { title: "Rules that survive the host", detail: "The MySQL triggers and procedures are mirrored in Python transactions, so the same rules hold on TiDB Cloud, which supports neither." },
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
    title: "Campus Notes",
    context: "Product and full stack",
    role: "Solo build",
    summary: "An anonymous Arabic check in that collects the real problems students face at university, with a private dashboard for the results.",
    highlights: [
      { title: "Private by design", detail: "The server validates every answer, stores no names or IPs, and signs each dashboard read with a key that expires in 5 minutes." },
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
    title: "Diabetes prediction app",
    context: "Machine learning",
    role: "Solo build",
    summary: "Takes eight clinical measurements and returns an instant prediction from a linear SVM. A learning project, not medical advice.",
    highlights: [
      { title: "Honest evaluation", detail: "Accuracy is measured on 154 held out records from a stratified split, next to 78.7% in training." },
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

export const about = {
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

/** "image" names a file in src/assets/figs, without .webp. */
export const awards = [
  { result: "1st place", title: "IEEE AI & CV Camp", issuer: "IEEE Benha University Student Branch", year: "2026", image: "cert-ieee-camp" },
  { result: "2× participant", title: "NASA Space Apps Challenge", issuer: "Galactic Problem Solver", year: "2026", image: "cert-space-apps" },
  { result: "90% score", title: "Machine Learning Summer Training, 120 hours", issuer: "NTI and ITIDA", year: "2026", image: "nti-ml-cert" },
];

export const contact = {
  title: "Have a role or a project that needs both ends built?",
  body: "Send the role, the stack and the timeline. I am happy to walk through any repo on a call.",
};
