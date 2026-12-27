/** Single source of truth for the portfolio content. Components only read from here. */

export const profile = {
  name: "Omar Bahaa",
  role: "Full stack and AI engineer",
  study: "Computer science student",
  status: "Open to academic opportunities, research internships and junior software or AI roles",
  location: "Egypt",
  workMode: "Remote or on site",
  email: "omarbahaa013@gmail.com",
  github: "https://github.com/OmarBahaa1",
  linkedin: "https://www.linkedin.com/in/omar-bahaa-5ab173351",
  replyTime: "Usually the same day",
  /** Drop the PDF in /public and set e.g. "/omar-bahaa-cv.pdf". Until then the Resume button opens /resume, built from this file. */
  cv: null as string | null,
};

export const hero = {
  lead: "I build web apps and AI systems with rules you can trace and numbers you can check.",
  cta: "See my work",
};

/**
 * What the guide says. One line per section, one per project (shown while
 * the project is pointed at), and a few for people who click on it.
 */
export const guide = {
  sections: {
    top: "Hi, I'm Omar. Scroll, I'll come along.",
    work: "Here's what I actually shipped.",
    experience: "The part of the job Git can't track.",
    about: "The longer story, kept short.",
  } as Record<string, string>,
  projects: {
    sarlock: "Radar sees through cloud. Reading it is the hard part.",
    asl: "Fifteen steady frames before I commit to a letter.",
    bloodbank: "No bag moves until four tests pass.",
    campus: "I ran out of ideas, so I asked my campus.",
    diabetes: "77.3% accurate, and still not a doctor.",
  } as Record<ProjectId, string>,
  pokes: [
    "Ask me about Campus Notes or SARlock.",
    "Careful, that's my good side.",
    "Pick a tool in About. Its projects light up.",
    "I do my own stunts. Small ones.",
    "Click a certificate. It zooms.",
    "Do that again. I have more moves.",
  ],
  /** Joins the lines above once a role has photos to show. */
  pokePhotos: "Click any experience to see the photos.",
  hide: "Hide the guide",
  show: "Show the guide",
};

/** Qur'an, Taha 20:114. Keep the Arabic exactly as written, diacritics included. */
export const verse = {
  arabic: "﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾",
  translation: "And say: My Lord, increase me in knowledge.",
  source: "Taha 20:114",
};

export type ProjectId = "sarlock" | "asl" | "bloodbank" | "campus" | "diabetes";

export type Project = {
  id: ProjectId;
  /** What a recruiter should remember, in one line */
  line: string;
  title: string;
  context: string;
  role: string;
  problem: string;
  /** Architecture and solution, one idea per entry. */
  solution: string[];
  /** How the system moves, start to finish */
  flow: string[];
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
    title: "SARlock",
    context: "NASA Space Apps 2026",
    role: "Team project. I built the radar data pipeline at the hackathon, then rebuilt the app into the current game.",
    problem: "Floods arrive under cloud and wildfires hide under smoke, so ordinary satellite cameras often see nothing. Radar sees through both, but its images are easy to misread.",
    solution: [
      "A browser game that hands you the evidence first. Compare two NASA and ISRO radar passes, mark what changed, name the cause, then see what the radar can and cannot prove.",
      "One Python tool searches, fetches, builds, checks and publishes a case, streaming only the area it needs. Your marker is scored against a change zone measured from the data.",
      "The app is plain ES modules with a MapLibre globe. Three.js loads only when a 3D scene opens.",
    ],
    flow: ["Search", "Fetch", "Build", "Check", "Publish"],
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
    line: "Reads the signed alphabet live from a webcam",
    title: "ASL real time translator",
    context: "1st place, IEEE AI & CV Camp",
    role: "Solo build",
    problem: "Webcams blur while a hand moves between signs, so a plain detector flickers and types the same letter twice.",
    solution: [
      "A YOLOv8 model I trained on a custom dataset reads the alphabet live. A letter locks only after 15 consecutive frames above 0.65 confidence.",
    ],
    flow: ["Webcam frame", "YOLOv8 detection", "15 steady frames", "Typed letter"],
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
    title: "Blood bank management system",
    context: "Full stack and database design",
    role: "Team lead",
    problem: "A blood bank serving several hospitals cannot let an unscreened, expired or incompatible bag reach a patient.",
    solution: [
      "Every bag starts in quarantine and is released only after four screening tests. The MySQL rules are mirrored in Python transactions, so they also hold on TiDB Cloud, which has no triggers.",
    ],
    flow: ["Donation", "Quarantine", "Four tests", "Release", "Hospital"],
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
    line: "Real student problems, collected to find ideas worth building",
    title: "Campus Notes",
    context: "Product and full stack",
    role: "Solo build",
    problem: "I kept struggling to find a project idea worth building. Guessing gave me projects nobody had asked for, and I wanted a real need to start from.",
    solution: [
      "So I stopped guessing and asked my university community. Campus Notes is an anonymous four step check in, in Arabic, where students say what gets in their way and how much it affects their day.",
      "The server validates every answer, stores no names or IPs, and signs each dashboard read with a key that expires in 5 minutes.",
    ],
    flow: ["Four step form", "Server validation", "Stored without names", "Signed dashboard"],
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
    title: "Diabetes prediction app",
    context: "Machine learning",
    role: "Solo build",
    problem: "A trained model sitting in a notebook helps nobody.",
    solution: [
      "A Streamlit app that turns eight clinical measurements into an instant prediction from a linear SVM, evaluated on 154 held out records. A learning project, not medical advice.",
    ],
    flow: ["Eight inputs", "Linear SVM", "Prediction"],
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

export const work = {
  title: "Selected work",
  open: "Case study",
  next: "Next project",
};

/**
 * One thing that opens in the detail drawer. "album" is a folder in
 * public/images/events/. Photos dropped there appear after a rebuild, sorted by
 * file name, and the name becomes the caption: "01-opening-day.jpg" shows
 * "Opening day". The certificate, if there is one, comes first.
 */
export type Moment = {
  id: string;
  when: string;
  title: string;
  org: string;
  line: string;
  story: string[];
  facts: { label: string; value: string }[];
  album: string;
  /**
   * Each folder inside the album is an event with its own block and photos. It
   * shows up by itself, titled after the folder. List it here to add words.
   */
  events?: { folder: string; title: string; when?: string; line?: string }[];
  certificate?: "ieee-camp" | "space-apps" | "nti-training";
  /** Something to open next: a project, or another moment by id. */
  project?: ProjectId;
  related?: string;
};

/**
 * Optional captions, by album and file name. Listed photos come first, in this
 * order. Everything else follows by file name, which also becomes its caption.
 */
export const captions: Record<string, [file: string, caption: string][]> = {
  "certifications/best-member": [["Best Member.jpg", "Best Member, Robotics & Arduino"]],
  "ieee-sight/humanova": [
    ["Humanova & IEEE Sight F-241.jpg", "Everyone at Humanova"],
    ["Humanova & IEEE Sight F-175.jpg", "Following the talks"],
    ["Humanova & IEEE Sight F-336.jpg", "After the last session"],
  ],
  "ieee-bub-mega": [
    ["Family.jpg", "The whole crowd at Turbo Cup"],
    ["Mega.jpg", "The team with the IEEE BUB flag"],
    ["7Y0A0651.JPG", "Thumbs up, all of us"],
    ["Team 7.jpeg", "Team 7"],
    ["cerrrrrrr.png", "Certificate of appreciation from IEEE BUB"],
  ],
  "ieee-robotics": [
    ["1st place!.jpg", "Receiving 1st place"],
    ["Sensors Session.jpeg", "Explaining how a flame sensor works"],
    ["PCB session.jpeg", "PCB session"],
    ["IEEE Flag.jpeg", "Wearing the IEEE flag"],
  ],
};

export const experience = {
  title: "Experience",
  ieee: "IEEE journey",
  ieeeNote: "My second year with IEEE BUB, the Benha University Student Branch. I started with robots and now chair a humanitarian technology group.",
  recognition: "Recognition and certifications",
  recognitionNote: "What came out of the camps, hackathons and courses.",
  photos: "Photos",
  events: "Events",
  empty: "Photos are on their way.",
  next: "Next",
  /** Appears by itself once a group has more than six cards. */
  more: "Show more",
  less: "Show fewer",
};

export const roles: Moment[] = [
  {
    id: "ieee-sight",
    when: "Current role",
    title: "Chair",
    org: "IEEE SIGHT",
    line: "Leading a group that puts engineering to work for local communities.",
    story: [
      "SIGHT is the IEEE program for humanitarian technology. Volunteers work with local communities and use engineering on problems those communities actually have.",
      "I chair the group. The order matters to me: understand the need first, prototype something small, then decide whether it deserves to grow.",
    ],
    facts: [
      { label: "Focus", value: "Humanitarian technology" },
      { label: "Works with", value: "Local communities" },
    ],
    album: "ieee-sight",
    events: [
      {
        folder: "humanova",
        title: "Humanova",
        when: "December 2026",
        line: "An IEEE SIGHT event on technology in humanity, at the British University in Egypt. Our new season hasn't started yet, so this is where the story begins.",
      },
    ],
  },
  {
    id: "ieee-bub-mega",
    when: "Latest season",
    title: "Technical Support",
    org: "IEEE BUB Mega Event",
    line: "Keeping the technical side running while the room is full.",
    story: [
      "The Mega Event is the big date in the IEEE BUB calendar. In the latest season I was on technical support.",
      "It is the job nobody notices when it goes well. You prepare early, stay close, and fix things quietly while everyone else watches the stage.",
    ],
    facts: [],
    album: "ieee-bub-mega",
  },
  {
    id: "ieee-robotics",
    when: "Where it started",
    title: "Robotics Member",
    org: "IEEE BUB",
    line: "Hardware prototypes and Arduino builds, in workshops and team sprints.",
    story: [
      "Hardware prototyping and embedded builds on Arduino, through workshops and team sprints.",
      "Hardware is honest. It works on the table or it doesn't, so you learn to build a rough version early and improve it from there.",
    ],
    facts: [
      { label: "Tools", value: "Arduino" },
      { label: "Format", value: "Workshops and sprints" },
    ],
    album: "ieee-robotics",
    related: "ieee-camp",
  },
];

/** Dates, hours and scores are copied from the certificates. */
export const awards: Moment[] = [
  {
    id: "ieee-camp",
    when: "1st place, 2026",
    title: "IEEE AI & CV Camp",
    org: "IEEE BUB",
    line: "Won the final project with a live sign language translator.",
    story: [
      "Three weeks of artificial intelligence and computer vision during Ramadan, run by the branch's Robotics & Arduino Committee and closed by a final project. Mine took 1st place.",
      "I built a translator that reads the signed alphabet from a webcam. The blur between two signs was harder than the model, so a letter only counts after 15 steady frames.",
    ],
    facts: [
      { label: "Result", value: "1st place" },
      { label: "Dates", value: "24 Feb to 17 Mar 2026" },
      { label: "Branch", value: "IEEE BUB" },
    ],
    album: "certifications/ieee-camp",
    certificate: "ieee-camp",
    project: "asl",
  },
  {
    id: "best-member",
    when: "Robotics & Arduino",
    title: "Best Member",
    org: "IEEE BUB",
    line: "Recognized for consistency, technical contributions and teamwork.",
    story: [
      "IEEE BUB named me Best Member for my work in the Robotics & Arduino committee.",
      "The recognition was for three things: showing up consistently, contributing on the technical side, and being someone the team could work with.",
    ],
    facts: [
      { label: "Award", value: "Best Member" },
      { label: "Committee", value: "Robotics & Arduino" },
      { label: "Branch", value: "IEEE BUB" },
    ],
    album: "certifications/best-member",
    related: "ieee-robotics",
  },
  {
    id: "space-apps",
    when: "2× participant, 2026",
    title: "NASA Space Apps Challenge",
    org: "Galactic Problem Solver",
    line: "Built the radar pipeline that later became SARlock.",
    story: [
      "A weekend hackathon on open space data. My team worked with satellite radar, and I built the pipeline that turns raw passes into something you can look at.",
      "The weekend ended but the idea stayed. I rebuilt the app afterwards into SARlock, a game where you read real radar like a detective.",
    ],
    facts: [
      { label: "Title", value: "Galactic Problem Solver" },
      { label: "Dates", value: "14 to 15 Nov 2026" },
      { label: "Took part", value: "Twice" },
    ],
    album: "certifications/space-apps",
    certificate: "space-apps",
    project: "sarlock",
  },
  {
    id: "nti-training",
    when: "90% score, 2026",
    title: "Machine Learning Summer Training",
    org: "NTI and ITIDA",
    line: "120 hours of machine learning, finished with a score of 90%.",
    story: [
      "A summer course in machine learning at the National Telecommunication Institute, with ITIDA.",
      "90 of the 120 hours were technical. The other 30 covered freelancing.",
    ],
    facts: [
      { label: "Score", value: "90%" },
      { label: "Dates", value: "19 Jul to 13 Aug 2026" },
      { label: "Length", value: "120 hours" },
    ],
    album: "certifications/nti-training",
    certificate: "nti-training",
  },
];

export const about = {
  title: "Rules in the right place, and numbers you can check.",
  body: "I'm a computer science student who likes leading teams, prototyping quickly and building real projects from the first sketch to the live version. I use AI tooling to move fast, and I review what it writes.",
};

/** What each tool was used for, checked against the repositories. "site" is this portfolio. */
export type ToolUse = ProjectId | "site";
const everywhere: ToolUse[] = ["sarlock", "asl", "bloodbank", "campus", "diabetes", "site"];
export const toolkit: { layer: string; tools: { name: string; in: ToolUse[] }[] }[] = [
  { layer: "Frontend", tools: [
    { name: "TypeScript", in: ["campus", "site"] },
    { name: "JavaScript", in: ["sarlock"] },
    { name: "React", in: ["campus"] },
    { name: "Next.js", in: ["campus"] },
    { name: "Three.js", in: ["sarlock"] },
    { name: "Tailwind CSS", in: ["campus", "site"] },
    { name: "Astro", in: ["site"] },
  ] },
  { layer: "Backend and data", tools: [
    { name: "Python", in: ["sarlock", "asl", "bloodbank", "diabetes"] },
    { name: "Flask", in: ["bloodbank"] },
    { name: "MySQL", in: ["bloodbank"] },
    { name: "NumPy", in: ["sarlock", "diabetes"] },
    { name: "SciPy", in: ["sarlock"] },
  ] },
  { layer: "AI and vision", tools: [
    { name: "PyTorch", in: ["asl"] },
    { name: "YOLOv8", in: ["asl"] },
    { name: "OpenCV", in: ["asl"] },
    { name: "scikit-learn", in: ["diabetes"] },
  ] },
  { layer: "Workflow", tools: [
    { name: "Git", in: everywhere },
    { name: "Vercel", in: ["sarlock", "bloodbank", "campus", "site"] },
  ] },
];

export const tools = {
  title: "Tools, and where I used them",
  hint: "Pick a project to see what it's made of, or a tool to see where I used it.",
  site: "this site",
  all: "all of them",
  also: "Also in daily use: AI assisted development and LaTeX.",
};

export const contact = {
  title: "Let's build something meaningful.",
  ask: "What brings you here?",
  topics: [
    { id: "research", label: "Research internship", reply: "Good. Tell me about the group and the question you are working on." },
    { id: "academic", label: "Academic opportunity", reply: "I'm listening. Which programme, and when does it start?" },
    { id: "role", label: "Junior role", reply: "Great. Tell me about the team, the stack and the timeline." },
    { id: "hello", label: "Just saying hello", reply: "Also welcome. What caught your eye?" },
  ],
  note: "Send opens your email app with the message ready. Nothing is stored here.",
  copied: "Email copied. Talk soon.",
  sent: "It should be open in your email app now. If not, copy my address below.",
};
