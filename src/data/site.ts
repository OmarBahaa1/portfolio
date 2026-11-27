/**
 * Single source of truth for the portfolio content.
 * Any value set to `null` renders as a visible {{placeholder}} on the page,
 * so search this file for `null` to find everything still to fill in.
 */

export const profile = {
  name: "Omar Bahaa",
  role: "Full stack and AI engineer",
  status: "Open to internships, junior roles and freelance",
  location: "Egypt",
  workMode: "Remote or on site",
  email: "omarbahaa013@gmail.com",
  github: "https://github.com/OmarBahaa1",
  linkedin: "https://www.linkedin.com/in/omar-bahaa-5ab173351",
  availability: "Available immediately (open to internships, junior roles, and freelance projects)" as string | null,
  /** Written to follow "Reply time:" */
  replyTime: "Usually within a few hours (same day)" as string | null,
  /** Drop the PDF in /public and set e.g. "/omar-bahaa-cv.pdf" */
  cv: null as string | null,
};

export const mailto = `mailto:${profile.email}?subject=${encodeURIComponent("Opportunity for Omar Bahaa")}`;

export type Metric = { symbol: string; value: string | null; label: string };
export type Figure = {
  /** key into the figure map in CaseStudy.astro, or null for a placeholder slot */
  key: string | null;
  caption: string;
  /** filename to drop into src/assets/figs when key is null */
  slot?: string;
};

export type Project = {
  id: string;
  section: string;
  title: string;
  context: string;
  year: string;
  role: string | null;
  problem: string;
  solution: string;
  features: { title: string; detail: string }[];
  stack: string[];
  metrics: Metric[];
  metricNote?: string;
  figure: Figure;
  /** Second tab of the figure toggle. Defaults to "Architecture". */
  figureLabel?: string;
  /** Live UI capture: src/assets/figs/ui-<id>.webp. Without that file (or a live URL) the card shows only the figure. */
  ui?: { alt: string; caption: string };
  repo: string;
  live: string | null;
  liveLabel?: string;
};

export const projects: Project[] = [
  {
    id: "sarlock",
    section: "2.1",
    title: "SARlock",
    context: "NASA Space Apps 2026 · Team project",
    year: "2026",
    role: "Data engineering and pipeline",
    problem:
      "NISAR (NASA and ISRO) radar shows real surface change through cloud and at night, but its Level 2 products are huge HDF5 covariance grids that no visitor can read. The team needed real, comparable image pairs and numbers a story could cite.",
    solution:
      "SARlock is a story driven web experience where a guide named Sar walks visitors through real radar evidence. I owned the data side: a Python pipeline that finds matching NISAR L2 GCOV passes, streams only the needed window out of remote granules, and turns each pair into calibrated HH and HV images, change maps, measured metrics and the case JSON the app reads.",
    features: [
      { title: "Granule search and pairing", detail: "asf_search queries over each area, filtered so both dates share one track and frame (Track 114 Frame 165 for Chókwè, Track 132 Frame 61 for Kamchatka), with grid alignment checked before use." },
      { title: "Windowed remote reads", detail: "earthaccess, fsspec and h5py read only a 30 km window of the HH and HV grids, located from UTM coordinates with pyproj, then cached as NumPy arrays." },
      { title: "Radiometric processing", detail: "Multilooking averages linear power in 6×6 or 3×3 blocks before converting to dB, then a shared 2 to 98 percentile stretch builds the red and cyan change composite." },
      { title: "Measured hotspots", detail: "3×3 pixel ROIs quantify change, such as HV rising 8.19 dB over new lava against 0.18 dB at an unchanged reference." },
      { title: "Self checking build", detail: "Build scripts assert the five stage schema, image sizes, source IDs and text encoding, and fail if a spoiler word leaks into text shown before the challenge." },
    ],
    stack: ["Python", "asf_search", "earthaccess", "h5py", "NumPy", "pyproj", "Pillow", "NISAR L2 GCOV"],
    metrics: [
      { symbol: "cases", value: "2", label: "flood, volcano" },
      { symbol: "ΔHV", value: "+8.19 dB", label: "new lava ROI, Kamchatka" },
      { symbol: "σ", value: "1.58 dB", label: "window HV scatter" },
    ],
    metricNote: "Chókwè pair: 5 and 17 January 2026, a 12 day repeat. Kamchatka pair: 22 August and 9 October 2026, 48 days apart. The lava signal is more than 5× the background scatter. I made 13 commits, all on the data pipeline.",
    figure: {
      key: "sarlock",
      caption:
        "Chókwè, Mozambique, NISAR L2 GCOV HH at 60 m posting. (a) 5 January 2026. (b) 17 January 2026. (c) Change composite: red is brighter on 5 January, cyan on 17 January, so the flooded Limpopo corridor shows up in red.",
    },
    figureLabel: "Radar data",
    ui: {
      alt: "SARlock mission map: a 3D globe in a starfield with glowing markers and two mission cards, Limpopo River Valley in Mozambique and the Eastern Kamchatka Highlands in Russia, above a dialogue box from the robot guide Sar",
      caption: "The live mission map. Each glowing marker opens a guided story built on the radar pairs my pipeline prepares.",
    },
    repo: "https://github.com/7uSsieN58/SARlock",
    live: "https://sarlock.h7asons21.workers.dev/",
    liveLabel: "Play the demo",
  },
  {
    id: "asl",
    section: "2.2",
    title: "ASL real time translator",
    context: "1st place, IEEE AI & CV Camp",
    year: "2026",
    role: "Solo build: data, training, app",
    problem:
      "Webcams capture motion blur while a hand moves between signs. A plain detector flickers between letters and types the same letter twice.",
    solution:
      "A custom trained YOLOv8 nano model detects and classifies the ASL alphabet live, and a snapshot debouncing layer only commits a letter once the prediction holds steady.",
    features: [
      { title: "Snapshot debouncing", detail: "A letter locks only after confidence stays above 0.65 for 15 consecutive frames, which removes flicker and double typing." },
      { title: "Auto spacing", detail: "Dropping the hand out of frame inserts a space, and a cooldown timer paces the signer." },
      { title: "One pass inference", detail: "YOLOv8n handles bounding box regression and A to Z classification together at webcam frame rates." },
      { title: "Export", detail: "Translated sentences save straight to a text file from the Tkinter interface." },
    ],
    stack: ["YOLOv8", "PyTorch", "OpenCV", "Tkinter", "Roboflow", "Google Colab"],
    metrics: [
      { symbol: "mAP₅₀", value: "96.2%", label: "mean average precision" },
      { symbol: "P", value: "92.8%", label: "precision" },
      { symbol: "R", value: "88.7%", label: "recall" },
    ],
    metricNote: "100 epochs on 600+ augmented images, trained on a Tesla T4.",
    figure: {
      key: "asl",
      caption: "The translator interface: live detection on the left, the committed sentence on the right.",
    },
    repo: "https://github.com/OmarBahaa1/ASL-RealTime-Translator",
    live: null,
  },
  {
    id: "bloodbank",
    section: "2.3",
    title: "Blood bank management system",
    context: "Full stack · Database design",
    year: "2026",
    role: "Team lead: oversaw full system architecture, relational schema and MySQL medical triggers, and end to end integration",
    problem:
      "A central blood bank serving contracted hospitals cannot afford a bypassed rule. An expired or unscreened bag reaching a patient is a safety failure, not a bug.",
    solution:
      "Every medical rule lives inside MySQL 8 as triggers and a scheduled event, so the database itself refuses invalid states no matter which client writes to it. Flask serves the interface on top.",
    features: [
      { title: "Quarantine and screening", detail: "Bags stay quarantined until HIV, HBV, HCV and syphilis tests clear." },
      { title: "Automatic expiry", detail: "Each bag gets a 35 day shelf life on insert, read from a settings table, and a daily MySQL event marks overdue bags as expired." },
      { title: "Donor intervals", detail: "A waiting period of 90 days for male donors and 120 days for female donors is enforced on insert." },
      { title: "Compatibility table", detail: "Hospital requests are matched against a blood type compatibility table." },
    ],
    stack: ["Python", "Flask", "MySQL 8", "SQL triggers", "Vercel", "Aiven MySQL"],
    metrics: [
      { symbol: "tables", value: "10", label: "in the schema" },
      { symbol: "triggers", value: "7", label: "medical rules in the database" },
      { symbol: "expiry", value: "35 d", label: "per bag" },
    ],
    metricNote: "Plus 1 daily expiry event, 7 stored procedures and 6 reporting views.",
    figure: {
      key: "bloodbank-diagram",
      caption: "Lifecycle of a blood unit as the database enforces it. Each lettered edge is a trigger or the daily event in 03_triggers.sql, and double borders mark final states.",
    },
    ui: {
      alt: "Wateen blood bank dashboard in Arabic: totals for available, testing and short blood types and open requests, a shortage alert, a bar chart and cards of available bags per blood type with nearest expiry dates, and the open hospital requests sorted by priority",
      caption: "The live staff dashboard (demo admin account). Stock, expiry dates and shortage alerts all come from database views and triggers.",
    },
    repo: "https://github.com/OmarBahaa1/blood-bank-system",
    live: "https://blood-bank-system-ten-eta.vercel.app",
    liveLabel: "Open live app",
  },
  {
    id: "diabetes",
    section: "2.4",
    title: "Diabetes prediction app",
    context: "Machine learning · Streamlit",
    year: "2026",
    role: "Solo build",
    problem:
      "Screening data is only useful if someone can act on it quickly. A trained model sitting in a notebook helps nobody.",
    solution:
      "A Streamlit app that takes eight clinical measurements and returns an instant risk estimate from a linear support vector machine trained with scikit-learn.",
    features: [
      { title: "Eight clinical inputs", detail: "Pregnancies, glucose, blood pressure, skin thickness, insulin, BMI, pedigree function and age." },
      { title: "Linear SVM", detail: "A linear kernel SVC trained on standardized features, with a stratified 80/20 split of 768 records." },
      { title: "Instant prediction", detail: "The serialized model scores the form as soon as it is submitted." },
      { title: "Deployed", detail: "Hosted on Streamlit Community Cloud, so anyone can try it in a browser." },
    ],
    stack: ["Python", "scikit-learn", "NumPy", "Streamlit", "Jupyter"],
    metrics: [
      { symbol: "model", value: "linear SVM", label: "classifier" },
      { symbol: "acc", value: "77.3%", label: "test accuracy" },
      { symbol: "n", value: "8", label: "input features" },
    ],
    metricNote: "Measured on 154 held out records. Training accuracy was 78.7%.",
    figure: {
      key: "diabetes-diagram",
      caption: "Training pipeline from Diabetes_Prediction.ipynb and the serving path in the Streamlit app, with the measured accuracy highlighted.",
    },
    ui: {
      alt: "Diabetes Prediction Web App in Streamlit: eight clinical inputs filled with a sample patient, the Diabetes Test Result button, and the verdict The person is diabetic",
      caption: "The live Streamlit app scoring a sample patient taken from the training data.",
    },
    repo: "https://github.com/OmarBahaa1/diabetes-prediction-app",
    live: "https://diabetes-prediction-app-finvtzkxugsne9k2k3jags.streamlit.app/",
    liveLabel: "Open live app",
  },
];

export const focusAreas = [
  { id: "a", title: "Full stack web development", detail: "Schema, API and interface as one working system." },
  { id: "b", title: "AI engineering and LLM workflows", detail: "Training, evaluating and shipping models people can use." },
  { id: "c", title: "AI assisted development", detail: "Using AI tooling to move fast, then reviewing every line." },
  { id: "d", title: "Technical writing and LaTeX", detail: "Reports and documentation precise enough to hand off." },
];

export const stack = [
  { layer: "Frontend", tools: ["HTML", "CSS", "JavaScript", "Tkinter", "Streamlit"], refs: ["2.1", "2.2", "2.3", "2.4"] },
  { layer: "Backend and data", tools: ["Python", "Flask", "MySQL 8", "SQL triggers", "Aiven", "h5py", "asf_search", "earthaccess"], refs: ["2.1", "2.3"] },
  { layer: "AI and ML", tools: ["YOLOv8", "PyTorch", "OpenCV", "scikit-learn", "NumPy", "Roboflow", "Colab"], refs: ["2.2", "2.4"] },
  { layer: "Docs and writing", tools: ["LaTeX", "Markdown", "ERDs", "JSON contracts"], refs: ["2.1", "2.3"] },
  { layer: "Workflow", tools: ["Git", "GitHub", "Vercel", "AI assisted development", "LLM workflows"], refs: ["2.1", "2.2", "2.3", "2.4"] },
];

export const method = [
  {
    n: "1",
    title: "Model the problem",
    body: "Write down the schema, the constraints and the data before building any screen. Rules that matter belong where they cannot be skipped.",
    proof: "§2.3 enforces donor intervals and bag expiry in MySQL triggers, so no client can bypass them.",
  },
  {
    n: "2",
    title: "Build it end to end",
    body: "Ship one thin, working slice through every layer first: data, logic, interface and deployment. Then widen it.",
    proof: "§2.2 runs from a Roboflow dataset to Colab training to a desktop app anyone can run.",
  },
  {
    n: "3",
    title: "Document and hand off",
    body: "A README that runs, diagrams that match the code and contracts between modules, so a teammate can pick it up tomorrow.",
    proof: "§2.1 build scripts validate every case file and fail when a source ID is missing or a spoiler leaks.",
  },
];

// §5 Credentials, activities and honors. "image" names a file in src/assets/figs
// (without .webp). When that file is missing, the card and the certificate folio
// show an archive stub instead, so adding the scan later needs no code change.
export type Credential = {
  kind: "Honor" | "Credential" | "Activity";
  title: string;
  issuer: string | null;
  period: string | null;
  result: string | null;
  detail: string;
  ref: string | null;
  image: string;
  alt: string;
  caption: string;
};

export const recognition: Credential[] = [
  {
    kind: "Honor",
    title: "IEEE AI & CV Camp",
    issuer: "IEEE Benha University Student Branch",
    period: "24 February to 17 March 2026",
    result: "1st place winner",
    detail: "Ramadan Camp 2026 on artificial intelligence and computer vision. My ASL real time translator took first place in the final project.",
    ref: "2.2",
    image: "cert-ieee-camp",
    alt: "IEEE BUB Student Branch certificate awarding Omar Bahaa Eldin 1st place in the Ramadan Camp 2026 final project, Artificial Intelligence and Computer Vision",
    caption: "1st place certificate, IEEE BUB Ramadan Camp 2026.",
  },
  {
    kind: "Honor",
    title: "NASA Space Apps Challenge",
    issuer: null,
    period: "Two consecutive editions",
    result: "2× participant",
    detail: "Shipped an end to end prototype within each 48 hour hackathon. In 2026 I built the data pipeline for SARlock, which turns NISAR L band radar passes into guided stories about surface change.",
    ref: "2.1",
    image: "cert-space-apps",
    alt: "2026 NASA Space Apps Challenge certificate, Galactic Problem Solver, awarded to Omar Bahaa Eldin Elsayed for 14 to 15 November 2026",
    caption: "Galactic Problem Solver certificate, 14 to 15 November 2026.",
  },
  {
    kind: "Honor",
    title: "Science Fiction Story Competition",
    issuer: "Benha University, Student Scientific Activities",
    period: null,
    result: "5th place winner",
    detail: "Awarded 5th place for original science fiction storytelling, combining world building, narrative structure and speculative technology.",
    ref: null,
    image: "scifi-cert",
    alt: "Benha University certificate of appreciation, in Arabic, awarded to student Omar Bahaa Eldin Elsayed of the Faculty of Computers and Artificial Intelligence for 5th place in the Science Fiction Story Competition, Scientific Activity",
    caption: "Certificate of appreciation for 5th place, Benha University.",
  },
  {
    kind: "Credential",
    title: "Machine Learning Summer Training",
    issuer: "National Telecommunication Institute (NTI) & ITIDA",
    period: "19 July to 13 August 2026",
    result: "90% score · 120 hours",
    detail: "Completed 120 training hours (90 technical hours and 30 freelancing hours) with a 90% score. Student ID 302821.",
    ref: null,
    image: "nti-ml-cert",
    alt: "ITIDA and NTI certificate of training granted to Omar Bahaa Eldin Elsayed Elmorsy for the Machine Learning summer training course, 19 July to 13 August 2026: 120 hours, 90 technical and 30 freelancing, with a score of 90 percent",
    caption: "Certificate of training, ITIDA and NTI, summer 2026.",
  },
  {
    kind: "Activity",
    title: "IEEE BUB SB, Robotics & Arduino Committee",
    issuer: "IEEE Benha University Student Branch (IEEE BUB SB)",
    period: null,
    result: "Active committee member",
    detail: "Hands on hardware prototyping, embedded Arduino builds, and active contribution across the season’s technical workshops and team sprints.",
    ref: null,
    image: "ieee-bub-robotics-cert",
    alt: "IEEE BUB SB Robotics and Arduino Committee membership certificate",
    caption: "IEEE BUB SB Robotics & Arduino Committee certificate.",
  },
];

// Folios: each major section is printed as one sheet of the monograph.
export const folios = [
  { id: "top", n: "01", sec: "0", label: "Abstract" },
  { id: "trajectory", n: "02", sec: "1", label: "Trajectory" },
  { id: "work", n: "03", sec: "2", label: "Work" },
  { id: "stack", n: "04", sec: "3", label: "Stack" },
  { id: "method", n: "05", sec: "4", label: "Method" },
  { id: "recognition", n: "06", sec: "5", label: "Credentials" },
  { id: "faq", n: "07", sec: "6", label: "FAQ" },
  { id: "off-clock", n: "08", sec: "A", label: "Off-clock" },
  { id: "contact", n: "09", sec: "7", label: "Contact" },
] as const;

export const faq = [
  {
    q: "What roles are you looking for?",
    a: "Internships, junior full stack or AI engineering roles, and freelance projects. I am happiest where the database, the model and the interface all matter.",
  },
  {
    q: "Do you work remotely or on site?",
    a: "Both. I am based in Egypt, open to remote work across time zones, and to on site roles when the job needs it.",
  },
  {
    q: "When can you start?",
    a: profile.availability ? `${profile.availability}.` : null,
    slot: "availability",
  },
  {
    q: "Which stack do you work in most?",
    a: "Python with Flask and MySQL on the backend, vanilla JavaScript on the frontend, and PyTorch, YOLOv8 and scikit-learn for machine learning. I pick up new frameworks quickly when a team already has one.",
  },
  {
    q: "Is your AI work more than calling an API?",
    a: "Yes. The ASL translator is a YOLOv8 model I trained on a custom dataset, evaluated (96.2% mAP50) and wrapped in a working app, with my own debouncing logic on top.",
  },
  {
    q: "What kind of freelance work do you take on?",
    a: "Small to medium full stack builds, machine learning prototypes, and technical documentation or LaTeX reports. Send the scope and I will tell you honestly if it fits.",
  },
  {
    q: "Can I see the code?",
    a: "Yes. Every project on this page links to its public GitHub repository, and the live apps are linked where they exist.",
  },
  {
    q: "What is the best way to reach you?",
    a: profile.replyTime
      ? `Email ${profile.email} with the role, stack and timeline. Reply time: ${profile.replyTime.charAt(0).toLowerCase()}${profile.replyTime.slice(1)}.`
      : null,
    slot: "contact",
  },
];

// §1 Trajectory. Telemetry rows only restate facts already on this page.
export const trajectory = [
  {
    n: "01",
    key: "roots",
    title: "STEM and science roots",
    body: "I started at a STEM high school on the premedical track, drawn to work that directly helps people. Software engineering kept that purpose and added creative freedom: an idea can become something real that people use.",
    rows: [
      ["track", "STEM high school, premedical"],
      ["drive", "Build things that help people"],
      ["shift", "Medicine → software engineering"],
    ],
  },
  {
    n: "02",
    key: "loop",
    title: "Leadership and hackathons",
    body: "Competitive hackathons and team builds taught me to lead under pressure, ship working prototypes fast, and turn ambiguous problems into structured solutions.",
    rows: [
      ["mode", "Hackathons and team builds"],
      ["record", "2× NASA Space Apps · 1st place, IEEE AI & CV Camp"],
      ["habit", "Ambiguity → structure → prototype"],
    ],
  },
  {
    n: "03",
    key: "layers",
    title: "Engineering foundations",
    body: "I deliberately doubled down on computer science fundamentals, clean system architecture and reliable AI and web engineering, so what I build stands on a foundation meant to scale.",
    rows: [
      ["base", "Computer science fundamentals"],
      ["design", "Clean system architecture"],
      ["build", "Reliable AI and web engineering"],
    ],
  },
  {
    n: "04",
    key: "next",
    title: "What comes next",
    body: "Open to internships, junior roles and ambitious collaborations where thoughtful engineering meets human impact.",
    rows: [
      ["status", "Open to work"],
      ["roles", "Internships · junior roles · collaborations"],
      ["base", `${profile.location} · ${profile.workMode}`],
    ],
  },
] as const;

// §A Appendix · Off-clock
export const offClock = [
  {
    code: "TEAM_PLAY",
    motif: "pitch",
    title: "Football",
    tag: "Pitch & Tempo",
    body: "Nothing resets my focus faster than a competitive match—it keeps my instincts sharp on teamwork, quick decisions, and reading the field under pressure.",
  },
  {
    code: "VISUAL_NOTES",
    motif: "sketch",
    title: "Sketching",
    tag: "Freehand & Form",
    body: "Casual sketching on paper to unwind and train my eye for proportion, visual clarity, and structure before translating ideas into interfaces.",
  },
  {
    code: "STATUS: QUEUED",
    motif: "queue",
    title: "Content Creation",
    tag: "Launching Soon",
    body: "Preparing to share my learning journey publicly—breaking down software engineering, AI concepts, and hackathon lessons for fellow students.",
  },
] as const;
