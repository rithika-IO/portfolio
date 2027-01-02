import type { Accent } from "@/lib/theme";

interface NavLink {
  href: string;
  label: string;
}

interface SkillCategory {
  title: string;
  items: readonly string[];
}

/** Projects with a 3D scene. See components/system-map/scenes/registry.ts. */
export type SceneId = "axon" | "codeguardian" | "f1" | "jobengine" | "stackrun";

/** One part of a project, such as the frontend, and what it is built with. */
export interface StackPart {
  part: string;
  items: readonly string[];
}

export interface Project {
  title: string;
  year: string;
  desc: string;
  points: readonly string[];
  /** The technologies, in the parts that the project is made of. */
  stack: readonly StackPart[];
  github: string;
  /** Skills this repository really contains. Drives the beams in Skills. */
  uses: readonly SkillName[];
  scene?: SceneId;
}

interface EducationItem {
  title: string;
  place: string;
  date: string;
  desc: string;
}

interface Achievement {
  title: string;
  place: string;
  /** When it was completed. */
  date?: string;
  /** Colour of its branch in the Git history. */
  color: Accent;
  status: string;
  desc: string;
}

interface SocialLink {
  label: string;
  contactLabel?: string;
  href: string;
  external?: boolean;
}

interface HeroContent {
  headline: string;
  intro: readonly [who: string, what: string];
}

/** About is shown in parts, but reads as one text from top to bottom. */
interface AboutContent {
  focus: string;
  range: string;
  quality: string;
  community: string;
  /** Caption of the atom that About is shown inside of. */
  atom: string;
}

export const HERO: HeroContent = {
  headline: "SOFTWARE ENGINEER",
  intro: [
    "I'm a Software Engineering undergraduate at Informatics Institute of Technology, affiliated with the University of Westminster, based in Colombo, Sri Lanka.",
    "I build reliable backend systems and AI and machine learning applications, with a focus on clean architecture, testing and security.",
  ],
};

export const ABOUT: AboutContent = {
  focus:
    "My work combines backend development with AI and machine learning, from APIs and services to neural networks.",
  range:
    "I also build full-stack applications, and I am passionate about LLM applications, retrieval-augmented generation (RAG) and agentic AI workflows.",
  quality:
    "I place a strong emphasis on software quality and testing, with over 650 automated tests written across my projects.",
  community:
    "I have volunteered on projects with the Rotaract Club of IIT and attended hackathons with IEEE.",
  atom:
    "A hydrogen atom in its 3d state. Each dot is a place the electron could be found if you looked.",
};

export const CONTACT = {
  openTo:
    "I'm open to internships, collaborations and interesting projects.",
  bestWay: "The fastest way to reach me is email.",
} as const;

export const NAV_LINKS: readonly NavLink[] = [
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#cv", label: "CV" },
  { href: "#education", label: "Education" },
  { href: "#achievements", label: "Certificates" },
  { href: "#contact", label: "Contact" },
] as const;

export const SOCIALS: readonly SocialLink[] = [
  {
    label: "GitHub",
    href: "https://github.com/rithika-IO",
    external: true,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/rithika-mandiv",
    external: true,
  },
  {
    label: "Email",
    contactLabel: "Email Me",
    href: "mailto:rithikamandiv@gmail.com",
    external: false,
  },
] as const;

/** Shown from top to bottom in this order. */
export const SKILLS = [
  { title: "Programming Languages", items: ["Java", "Python", "JavaScript", "TypeScript", "C#", "Go", "C++"] },
  { title: "Backend & Frameworks", items: ["Node.js", "Express", "PHP", ".NET", "ASP.NET Core", "Spring Boot", "Entity Framework Core", "Hibernate", "Prisma", "BullMQ", "FastAPI", "Socket.IO", "WebSockets"] },
  { title: "Frontend", items: ["HTML", "CSS", "React", "Next.js", "Tailwind CSS", "Vite", "TanStack Query", "React Router", "GSAP", "Three.js", "React Three Fiber", "Framer Motion", "shadcn/ui", "Radix UI", "Recharts", "Axios", "Leaflet", "EJS", "jQuery", "JavaFX"] },
  { title: "Data & Machine Learning", items: ["Pandas", "NumPy", "Scikit-learn", "FastF1", "Streamlit", "Altair", "Data Analysis", "Classification", "Regression", "Clustering", "Ensemble Methods", "Neural Networks", "MLOps", "Cloud ML"] },
  { title: "LLM Applications", items: ["Prompt Engineering", "RAG Systems", "LangChain", "LangGraph", "Pydantic", "Structured Output", "Tool Calling", "AI Agents", "OpenAI API", "OpenRouter", "NVIDIA NIM", "Gradio"] },
  { title: "Databases", items: ["PostgreSQL", "MySQL", "MariaDB", "SQLite", "MongoDB", "Redis", "Flyway"] },
  { title: "Testing", items: ["JUnit", "Mockito", "MockMvc", "xUnit", "Testcontainers", "pytest", "Vitest", "GoogleTest"] },
  { title: "Tools", items: ["Git", "GitHub", "VS Code", "IntelliJ IDEA", "Figma", "Maven", "Vercel", "Docker", "Kubernetes", "GitHub Actions", "ESLint", "Semgrep", "Railway", "Rider", "Ruff", "golangci-lint", "SonarQube Cloud", "CMake", "Jupyter Notebook"] },
] as const satisfies readonly SkillCategory[];

/** Every skill above, so a typo in a project's `uses` does not compile. */
export type SkillName = (typeof SKILLS)[number]["items"][number];

/**
 * Tools that /llms.txt also lists together, because people and machines search
 * for them as one skill. The page shows them among the other tools.
 */
export const DEVOPS: { uses: readonly SkillName[]; learns: readonly SkillName[] } = {
  uses: ["Docker", "GitHub Actions", "Vercel", "Railway"],
  learns: ["Kubernetes"],
};

export const PROJECTS: readonly Project[] = [
  {
    title: "axon",
    year: "2026",
    desc: "A small deep learning engine written from scratch in C++20. It trains neural networks, saves them and uses them to make predictions, with no dependencies outside its tests.",
    points: [
      "Built tensors and reverse-mode automatic differentiation from scratch, and checked every gradient rule against a numerical estimate.",
      "Trained a network on the MNIST handwritten digits to 97.51% test accuracy, at 1.2 seconds per epoch on an Apple M3 Pro.",
      "Made matrix multiplication up to 27.7 times faster than the simple triple loop by working in cache-sized tiles, which helped cut an epoch from about 13 seconds to 1.2.",
      "Covered the engine with 337 automated tests, run with memory and undefined-behaviour checks in CI on Linux and macOS, and released it as version 1.0.0.",
    ],
    stack: [
      { part: "Language", items: ["C++20"] },
      { part: "Build", items: ["CMake", "GitHub Actions"] },
      { part: "Testing", items: ["GoogleTest", "CTest", "AddressSanitizer", "UndefinedBehaviorSanitizer"] },
    ],
    github: "https://github.com/rithika-IO/axon",
    uses: ["C++", "Neural Networks", "CMake", "GoogleTest", "GitHub Actions", "Git", "GitHub"],
    scene: "axon",
  },
  {
    title: "CodeGuardian AI",
    year: "2026",
    desc: "A GitHub-integrated static code analysis platform that connects repositories, runs ESLint and Semgrep through an asynchronous BullMQ pipeline, and provides AI-assisted explanations for individual findings.",
    points: [
      "Built a modular monolith with a separate BullMQ analysis worker so long-running repository scans never block HTTP requests.",
      "Integrated GitHub OAuth with AES-256-GCM encrypted token storage and Redis-backed server-side sessions.",
      "Normalized ESLint and Semgrep output into a common finding representation, stored in PostgreSQL via Prisma.",
      "Deliberately separated deterministic finding detection from AI explanation, using an AI provider only to explain findings that already exist.",
    ],
    stack: [
      { part: "Frontend", items: ["React", "TypeScript", "Vite", "Tailwind CSS", "React Router", "TanStack Query", "shadcn/ui", "Radix UI", "React Bits", "Bklit charts", "Lucide", "Three.js", "GSAP"] },
      { part: "Backend", items: ["Node.js", "Express", "TypeScript", "BullMQ", "Argon2id", "GitHub OAuth"] },
      { part: "Data", items: ["PostgreSQL", "Prisma", "Redis"] },
      { part: "Analysis", items: ["ESLint", "Semgrep", "OpenRouter"] },
      { part: "Tools", items: ["Docker Compose"] },
    ],
    github: "https://github.com/rithika-IO/codeguardian-ai",
    uses: ["React", "Tailwind CSS", "Vite", "TanStack Query", "React Router", "shadcn/ui", "Node.js", "Express", "Prisma", "BullMQ", "TypeScript", "PostgreSQL", "Redis", "Docker", "ESLint", "Semgrep", "Radix UI", "Three.js", "React Three Fiber", "OpenRouter", "GSAP", "Git", "GitHub"],
    scene: "codeguardian",
  },
  {
    title: "Cyber Log Analyzer",
    year: "2026",
    desc: "A production-style cybersecurity log analysis platform with a React frontend, Node.js backend, and PostgreSQL database for uploading, parsing, and investigating security logs.",
    points: [
      "Implemented JWT-based authentication for secure user sessions.",
      "Built a file upload pipeline that parses raw log files and stores structured entries in PostgreSQL.",
      "Designed a dashboard surfacing security alerts, threat summaries, and log statistics in real time.",
      "Exposed a RESTful API for log ingestion, querying, and alert management.",
    ],
    stack: [
      { part: "Frontend", items: ["React", "TypeScript", "Vite", "Tailwind CSS", "React Router", "Axios", "Framer Motion", "Recharts", "Lucide"] },
      { part: "Backend", items: ["Node.js", "Express", "TypeScript", "Socket.IO", "JSON Web Tokens", "bcryptjs", "Multer"] },
      { part: "Data", items: ["PostgreSQL"] },
      { part: "Analysis", items: ["Python", "Pandas", "NumPy", "Scikit-learn"] },
      { part: "Tools", items: ["Docker"] },
    ],
    github: "https://github.com/rithika-IO/cyber-log-analyzer",
    uses: ["React", "Tailwind CSS", "Vite", "React Router", "Node.js", "Express", "Python", "TypeScript", "PostgreSQL", "Vercel", "Docker", "ESLint", "Railway", "Pandas", "NumPy", "Scikit-learn", "Axios", "Framer Motion", "Recharts", "Socket.IO", "Git", "GitHub"],
  },
  {
    title: "BudgetWise",
    year: "2026",
    desc: "A full-stack personal finance management application with budget forecasting, built using React, Node.js, PostgreSQL, and a Python FastAPI forecasting service.",
    points: [
      "Built a React and TypeScript frontend for managing income, expenses, budgets, and financial categories.",
      "Developed a Node.js and Express API layer for handling finance-related CRUD operations.",
      "Used PostgreSQL for structured financial data storage.",
      "Integrated a Python FastAPI microservice for budget forecasting and overspending prediction.",
    ],
    stack: [
      { part: "Frontend", items: ["React", "TypeScript", "Vite", "React Router", "Recharts"] },
      { part: "Backend", items: ["Node.js", "Express", "TypeScript"] },
      { part: "Data", items: ["PostgreSQL"] },
      { part: "Forecast", items: ["Python", "FastAPI"] },
    ],
    github: "https://github.com/rithika-IO/budgetwise",
    uses: ["CSS", "React", "Vite", "React Router", "Node.js", "Express", "FastAPI", "Python", "TypeScript", "PostgreSQL", "ESLint", "Pydantic", "Recharts", "Git", "GitHub"],
  },
  {
    title: "F1 Winner Prediction System",
    year: "2026",
    desc: "A Python machine-learning pipeline that predicts Formula 1 race winners using historical data collected via FastF1 across multiple seasons.",
    points: [
      "Automated multi-season dataset generation using the FastF1 API for historical race data collection.",
      "Engineered 11 features from qualifying and grid positions, recent driver form, team averages and track type using Pandas.",
      "Trained and evaluated classification models with Scikit-learn, optimising for prediction accuracy.",
      "Built an end-to-end prediction pipeline covering data ingestion, preprocessing, and inference.",
    ],
    stack: [
      { part: "Data", items: ["Python", "FastF1", "Pandas", "NumPy"] },
      { part: "Model", items: ["Scikit-learn", "Joblib"] },
      { part: "Dashboard", items: ["Streamlit", "Altair"] },
    ],
    github: "https://github.com/rithika-IO/F1-winner-prediction",
    uses: ["Python", "Pandas", "NumPy", "Scikit-learn", "FastF1", "Data Analysis", "Classification", "Ensemble Methods", "Streamlit", "Altair", "Git", "GitHub"],
    scene: "f1",
  },
  {
    title: "CareNexus",
    year: "2026",
    desc: "A healthcare operations and insurance management system that manages patients, doctors, appointments, medical records, insurance policies and claims. It uses a client-server architecture with a JavaFX desktop frontend, a Spring Boot REST API and a PostgreSQL database.",
    points: [
      "Built a layered Spring Boot backend (controller → service → repository) exposing a REST API consumed by the JavaFX frontend.",
      "Modeled six relational domains in PostgreSQL with Flyway-managed schema migrations and enforced referential integrity.",
      "Implemented full appointment and insurance-claim lifecycles with strict validation and structured API error handling.",
      "Covered the backend with 83 automated tests using JUnit 5, Mockito, and MockMvc, run automatically via GitHub Actions CI.",
    ],
    stack: [
      { part: "Desktop", items: ["Java", "JavaFX", "Java HTTP Client", "Jackson"] },
      { part: "Backend", items: ["Spring Boot", "Spring Web MVC", "Spring Data JPA", "Hibernate", "Jakarta Validation"] },
      { part: "Data", items: ["PostgreSQL", "Flyway"] },
      { part: "Testing", items: ["JUnit 5", "Mockito", "MockMvc"] },
      { part: "Tools", items: ["Maven", "GitHub Actions"] },
    ],
    github: "https://github.com/rithika-IO/CareNexus",
    uses: ["Spring Boot", "Hibernate", "Java", "PostgreSQL", "Maven", "GitHub Actions", "JUnit", "Mockito", "JavaFX", "Flyway", "MockMvc", "Git", "GitHub"],
  },
  {
    title: "JobEngine",
    year: "2026",
    desc: "A distributed background job processing engine with a database-backed queue, built with a .NET worker service, an ASP.NET Core minimal API, and a React dashboard.",
    points: [
      "Implemented atomic job claiming across concurrent workers using PostgreSQL's FOR UPDATE SKIP LOCKED, verified by an integration test.",
      "Built exponential backoff with full jitter, dead-lettering, and stale claim recovery for workers that crash mid-job.",
      "Designed a generic handler-registration system so new job types require no changes to the engine itself.",
      "Covered the system with 73 automated tests, including integration tests run against real PostgreSQL via Testcontainers.",
    ],
    stack: [
      { part: "Engine", items: ["C#", ".NET", "ASP.NET Core", "Docker Compose"] },
      { part: "Dashboard", items: ["React", "TypeScript", "Vite", "Tailwind CSS", "TanStack Query", "React Router"] },
      { part: "Data", items: ["PostgreSQL", "Entity Framework Core", "Npgsql"] },
      { part: "Testing", items: ["xUnit", "Testcontainers", "WebApplicationFactory"] },
    ],
    github: "https://github.com/rithika-IO/JobEngine",
    uses: ["React", "Tailwind CSS", "Vite", "TanStack Query", "React Router", ".NET", "ASP.NET Core", "Entity Framework Core", "C#", "TypeScript", "PostgreSQL", "Docker", "ESLint", "xUnit", "Testcontainers", "Git", "GitHub"],
    scene: "jobengine",
  },
  {
    title: "Aircraft Tracker",
    year: "2026",
    desc: "A real-time aircraft tracking app for South Asian airspace: a Python and FastAPI backend polls the OpenSky Network and pushes live positions over WebSockets to a React and TypeScript map.",
    points: [
      "Built an on-demand poller that only queries OpenSky while viewers are connected, with a 60-second grace period, keeping usage within a 4,000-credit daily API budget.",
      "Broadcast a single upstream fetch to every connected client over WebSockets, with Origin validation on the socket endpoint and automatic reconnection with exponential back-off in the UI.",
      "Handled upstream failures deliberately: OAuth2 token caching with one bounded retry on 401, rate-limit pauses on 429, and stale-snapshot resends so the interface shows a delayed state instead of a blank map.",
      "Tested without touching the network using an httpx mock transport and an application factory, with Ruff, ESLint, pytest, Vitest and SonarQube Cloud enforced in GitHub Actions CI.",
    ],
    stack: [
      { part: "Frontend", items: ["React", "TypeScript", "Vite", "Tailwind CSS", "Leaflet", "React Leaflet", "OpenStreetMap"] },
      { part: "Backend", items: ["Python", "FastAPI", "WebSockets", "Pydantic", "httpx"] },
      { part: "Testing", items: ["pytest", "pytest-asyncio", "Vitest"] },
      { part: "Quality", items: ["Ruff", "ESLint", "SonarQube Cloud", "GitHub Actions"] },
    ],
    github: "https://github.com/rithika-IO/aircraft-tracker",
    uses: ["React", "Tailwind CSS", "Vite", "Leaflet", "FastAPI", "Python", "TypeScript", "GitHub Actions", "ESLint", "Ruff", "SonarQube Cloud", "pytest", "Vitest", "Pydantic", "WebSockets", "Git", "GitHub"],
  },
  {
    title: "stackrun",
    year: "2026",
    desc: "A command-line tool written in Go that runs every service a project needs from one config file, merges their output into one stream, and shuts them all down cleanly.",
    points: [
      "Implemented graceful shutdown that sends SIGTERM to each service's process group, waits for a configurable timeout, then escalates to SIGKILL so no child processes are left running.",
      "Built automatic restarts with exponential backoff from 1 second up to 30 seconds, a five-attempt limit, and a healthy-run reset so a crashing service cannot loop forever.",
      "Added strict YAML config validation that rejects unknown fields and reports every mistake at once, with aligned, colour-coded log prefixes per service.",
      "Shipped as a single binary with prebuilt macOS and Linux releases, tested with Go's race detector, and linted with golangci-lint in CI on Linux and macOS.",
    ],
    stack: [
      { part: "Language", items: ["Go"] },
      { part: "Libraries", items: ["Cobra", "go-yaml"] },
      { part: "Testing", items: ["Go race detector"] },
      { part: "Quality", items: ["golangci-lint", "SonarQube Cloud", "GitHub Actions"] },
    ],
    github: "https://github.com/rithika-IO/stackrun",
    uses: ["Go", "GitHub Actions", "golangci-lint", "SonarQube Cloud", "Git", "GitHub"],
    scene: "stackrun",
  },
  {
    title: "Expense Recorder",
    year: "2026",
    desc: "A full-stack web application for managing personal expenses with server-side rendering and real-time dynamic updates.",
    points: [
      "Built RESTful CRUD endpoints with Express and SQLite for persistent storage.",
      "Implemented AJAX-powered dynamic updates without full page reloads.",
      "Rendered views server-side using EJS templates for fast initial loads.",
    ],
    stack: [
      { part: "Frontend", items: ["EJS", "HTML", "CSS", "JavaScript", "jQuery"] },
      { part: "Backend", items: ["Node.js", "Express"] },
      { part: "Data", items: ["SQLite"] },
    ],
    github: "https://github.com/rithika-IO/expenseRecorder",
    uses: ["HTML", "CSS", "JavaScript", "Node.js", "Express", "SQLite", "EJS", "jQuery", "Git", "GitHub"],
  },
  {
    title: "Portfolio Website",
    year: "2026",
    desc: "This site: a journey from one particle to a galaxy. A hydrogen atom turns into my portrait, five projects run as live 3D machines, and every automated test I have written is a light around a star.",
    points: [
      "Wrote a small WebGL engine that draws up to hundreds of thousands of dots, so the hero, the tests and the galaxy work without a 3D library.",
      "Built five project scenes in Three.js that visitors can use, including axon's trained network, which reads digits they draw in the browser.",
      "Used real physics: the atom is sampled from the wave function of hydrogen, and the lights around the star follow Kepler's third law.",
      "Made every section readable without WebGL or animation, and lowered the drawing quality by itself on devices that cannot keep up.",
      "Added an AI helper that answers questions only from the facts of this site, with strict input checks, a second model as backup and 24 test questions, some of them tricks.",
    ],
    stack: [
      { part: "Frontend", items: ["Next.js", "React", "TypeScript", "Tailwind CSS"] },
      { part: "3D and dots", items: ["Three.js", "React Three Fiber", "WebGL"] },
      { part: "Motion", items: ["GSAP", "Framer Motion"] },
      { part: "AI", items: ["Cloudflare Workers AI"] },
      { part: "Hosting", items: ["Vercel"] },
    ],
    github: "https://github.com/rithika-IO/portfolio",
    uses: ["React", "Next.js", "Tailwind CSS", "GSAP", "Three.js", "TypeScript", "Vercel", "ESLint", "React Three Fiber", "Framer Motion", "Git", "GitHub"],
  },
] as const;

/** Made by scripts/cv.py, which leaves out phone numbers and referees. */
export const CV = {
  href: "/Rithika_Mandiv_CV.pdf",
  /** Pictures of the pages in the colours of the site, 1000 by 1414 pixels. */
  pages: ["/cv/page-1.webp", "/cv/page-2.webp"],
  text: "My studies, skills, projects and activities on two pages. I am looking for a software engineering internship.",
  note: "My phone number and references are available on request.",
} as const;

/** Opens the history, as if someone found it much later. */
export const RECORD =
  "Here lieth the record of an early engineer, found at Colombo, in the 21st century.";

export const EDUCATION: readonly EducationItem[] = [
  {
    title: "BEng (Hons) Software Engineering",
    place: "Informatics Institute of Technology (IIT), University of Westminster",
    date: "2025 – Present",
    desc: "Currently studying Software Engineering with a focus on programming, web development, databases, and software design principles.",
  },
  {
    title: "Foundation Certificate in Higher Education",
    place: "Informatics Institute of Technology (IIT)",
    date: "Completed 2025",
    desc: "Completed foundation studies with Merit, covering computing fundamentals and introduction to programming.",
  },
  {
    title: "GCE Ordinary Level (O/L)",
    place: "Mahinda Rajapakse College",
    date: "2024",
    desc: "Completed Ordinary Level education before progressing into higher education in software engineering.",
  },
] as const;

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    title: "Professional Certificate in Web Development",
    place: "Informatics Institute of Technology (IIT)",
    date: "Oct 2025",
    color: "violet",
    status: "Distinction",
    desc: "Achieved Distinction while learning core web development concepts including HTML, CSS, and JavaScript.",
  },
  {
    title: "Professional Certificate in Python Programming",
    place: "Informatics Institute of Technology (IIT)",
    date: "Nov 2025",
    color: "brass",
    status: "Completed",
    desc: "Gained a strong foundation in Python including logic building, functions, and problem-solving.",
  },
  {
    title: "Professional Certificate in Machine Learning",
    place: "Informatics Institute of Technology (IIT)",
    date: "Sep 2026",
    color: "cyan",
    status: "Completed",
    desc: "Gained a strong foundation in machine learning including regression, classification, clustering, neural networks, and MLOps fundamentals.",
  },
  {
    title: "Building LLM Applications With Prompt Engineering",
    place: "NVIDIA Deep Learning Institute",
    date: "Dec 2026",
    color: "red",
    status: "Completed",
    desc: "A hands-on course in Jupyter notebooks on prompt design, LangChain chains, chat messages, structured output with Pydantic, and tools and agents.",
  },
  {
    title: "Introduction to Kubernetes",
    place: "The Linux Foundation",
    date: "Expected Jan 2027",
    color: "violet",
    status: "In progress",
    desc: "Learning the architecture and building blocks of Kubernetes, and how to run containerized applications on a cluster with Minikube.",
  },
] as const;

