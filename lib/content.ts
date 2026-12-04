// All the words on the site live here. Edit this file, not the components.

export const SITE = {
  name: "Soumyadeep Das",
  short: "Soumyadeep",
  role: "Full-stack developer",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "papaidas24656@gmail.com",
  city: "Kolkata",
  timeZone: "Asia/Kolkata",
  github: "https://github.com/Soumyadeep7911",
  linkedin: "https://www.linkedin.com/in/soumyadeep7911/",
};

export const PAGES = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/contact", label: "Contact" },
];

export const HERO = {
  line1: "FULL-STACK",
  line2: "DEVELOPER",
  tag: "[ MERN · SPRING BOOT · REST APIS ]",
  lede: "Full-stack engineer building secure, high-speed web applications—from JWT-authenticated APIs and recommendation engines to real-time data dashboards.",
  stats: [
    { value: 3, suffix: "", label: "PROJECTS_BUILT" },
    { value: 3, suffix: "", label: "CERTIFICATIONS" },
  ],
  rows: [
    ["ROLE", "FULL-STACK DEVELOPER"],
    ["STACK", "MERN / SPRING BOOT"],
    ["FOCUS", "SECURE APIS / DATA UIS"],
  ] as [string, string][],
  // Edit the AVAILABILITY line if it is not true for you right now.
  ticker: [
    { v: "FULL-STACK DEVELOPER" },
    { k: "AVAILABILITY", v: "OPEN" },
    { k: "STACK", v: "REACT / NODE / SPRING BOOT" },
    { k: "BASED", v: "KOLKATA, IN" },
    { k: "GRADUATE", v: "2025" },
  ] as { k?: string; v: string }[],
};

export type Project = {
  n: string;
  kind: string;
  year: string;
  title: string;
  blurb: string;
  tags: string[];
  href?: string;
  image: string;
};

export const PROJECTS: Project[] = [
  {
    n: "01",
    kind: "FULL-STACK APP · MERN",
    year: "2024",
    title: "Library Management System",
    blurb:
      "A library platform with a custom recommendation engine that reads user preference metadata and genre history to suggest books. Secured with JWT authentication and role-based access control for admins.",
    tags: ["React 18", "Node.js", "MongoDB", "Express", "JWT", "Mongoose"],
    href: "https://github.com/Soumyadeep7911/LibraryManagementSystem_MERN-with-Book-Recommendation-Algorithm",
    image: "/projects/library-management.jpg",
  },
  {
    n: "02",
    kind: "DATA UI · JPMORGAN SIMULATION",
    year: "2024",
    title: "JPMorgan Chase Stock Price Feed Interface",
    blurb:
      "A live stock price feed interface built in React for the JPMorgan Chase software engineering simulation, with Python handling the data feed and a custom graph that makes the output easy for traders to read.",
    tags: ["React", "Python", "REST API", "Financial feeds"],
    href: "https://github.com/Soumyadeep7911/forage-midas-1",
    image: "/projects/jpmorgan-stock-feed.jpg",
  },
  {
    n: "03",
    kind: "WEB APP · E-COMMERCE",
    year: "2023",
    title: "E-Commerce Platform",
    blurb:
      "A responsive storefront built with Tailwind CSS, with RESTful APIs for inventory, carts and secure checkout, and Redux keeping state in sync across components.",
    tags: ["React.js", "Redux", "Node.js", "Tailwind CSS"],
    image: "/projects/ecommerce-platform.jpg",
  },
];

export const SKILLS = [
  { name: "Languages", items: ["Java", "C++", "JavaScript (ES6+)", "Python", "SQL", "PHP", "HTML5", "CSS3"] },
  { name: "Frameworks", items: ["React.js", "Node.js", "Express.js", "Spring Boot", "Redux"] },
  { name: "Databases", items: ["MongoDB", "MySQL", "PostgreSQL", "Mongoose ODM"] },
  { name: "Tools", items: ["Git", "GitHub", "Docker", "Postman", "VS Code", "Kafka", "H2 Database"] },
  { name: "Core concepts", items: ["Data Structures & Algorithms", "RESTful API design", "OOP"] },
];

export const FACTS = {
  education: "B.Tech in Computer Science and Engineering, Narula Institute of Technology (MAKAUT), Kolkata, 2021–2025",
  experience: "Software Engineering Job Simulation, JPMorgan Chase & Co. (remote), 2024",
  certifications: [
    "IBM Full Stack Software Developer Professional Certificate (Coursera)",
    "JPMorgan Chase Software Engineering Job Simulation (Forage)",
    "Introduction to Software Engineering (IBM)",
  ],
  interests: "Competitive gaming (Valorant, Apex Legends), guitar, sketching and nature photography",
};
