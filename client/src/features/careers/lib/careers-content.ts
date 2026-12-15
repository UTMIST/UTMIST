import {
  BookOpen, CalendarDays, Code2, FlaskConical, Handshake,
  Megaphone, Newspaper, Rocket, Server, Users,
  type LucideIcon,
} from "lucide-react";

interface Department {
  name: string;
  icon: LucideIcon;
  description: string;
  href?: string;
}

export const careerDepartments: Department[] = [
  {
    name: "Academics",
    icon: BookOpen,
    description: "Teach machine learning through lectures, workshops, and reading groups.",
    href: "/ml-fundamentals",
  },
  {
    name: "Engineering",
    icon: Code2,
    description: "Lead design teams and build machine learning projects from the ground up.",
    href: "/projects",
  },
  {
    name: "Infrastructure",
    icon: Server,
    description: "Build and maintain the tools and computing resources our teams use.",
  },
  {
    name: "Research",
    icon: FlaskConical,
    description: "Explore research questions, run experiments, and share your findings.",
  },
  {
    name: "Startups",
    icon: Rocket,
    description: "Help student founders find cofounders, users, and funding through MISTic R&D.",
    href: "/startups",
  },
  {
    name: "Logistics",
    icon: CalendarDays,
    description: "Plan the workshops, conferences, and hackathons that bring students together.",
    href: "/events",
  },
  {
    name: "Internal Affairs",
    icon: Users,
    description: "Welcome new members and help teams across the club stay connected.",
  },
  {
    name: "Partnerships",
    icon: Handshake,
    description: "Connect students with industry partners and sponsors.",
    href: "/sponsors",
  },
  {
    name: "Content",
    icon: Newspaper,
    description: "Write technical articles and notebooks for our DeMISTify newsletter.",
    href: "/blog",
  },
  {
    name: "Marketing",
    icon: Megaphone,
    description: "Design graphics and tell the stories behind our projects and events.",
  },
];

export const recruitmentTimeline = [
  {
    period: "July – August",
    roles: "ML project leads",
    steps: "Submit a project proposal and application form, then interview with a team member.",
  },
  {
    period: "September",
    roles: "ML project developers and other internal roles",
    steps: "Submit an application form, then interview with a team member.",
  },
  {
    period: "January",
    roles: "Internal roles as needed",
    steps: "Submit an application form, then interview with a team member.",
  },
];

export const careerFaq = [
  {
    question: "What is a department at UTMIST?",
    answer: "Each department is a team led by a vice president. Some teams teach workshops and publish articles. Others run ML projects, support student founders, organize events, or manage club operations.",
  },
  {
    question: "Do I need machine learning experience to join?",
    answer: "No. We welcome students from all faculties and programs. Our beginner workshops and resources can help you get started with machine learning.",
  },
  {
    question: "How can I get involved in a project?",
    answer: "You can join an existing design team as a developer or propose your own project as a lead. Check the recruitment timeline and open positions for application details.",
  },
  {
    question: "What resources can members use?",
    answer: "Members have access to computing resources, technical guides, workshops, mentorship, and spaces to collaborate on projects.",
  },
  {
    question: "Can I participate without an executive role?",
    answer: "Yes. General members can attend workshops, research talks, hackathons, and conferences throughout the year.",
  },
];
