import Link from "next/link";
import styles from "./HelpView.module.css";

const SECTIONS = [
  {
    id: "dashboard",
    title: "Dashboard",
    body: "Your home view. Project cards show progress and team members you have added. Charts summarize status mix, risks, and monthly project volume. The right column shows recent activity and upcoming milestones without growing the page endlessly.",
  },
  {
    id: "new-project",
    title: "New Project",
    body: "Paste a raw client message and click Generate Project Plan. Gemini turns it into a structured plan: title, tasks, milestones, estimate, and risks. Nothing is saved until you review and click Save project.",
  },
  {
    id: "generation",
    title: "How generation works",
    body: "The AI reads the full client message and extracts every actionable deliverable into tasks with title, description, priority, status, estimated hours, and suggested due dates. The review screen lists the complete task set so you can edit or remove items before saving.",
  },
  {
    id: "edit",
    title: "Editing tasks & plans",
    body: "After generation (and anytime on a project detail page) you can edit project title, status, priority, dates, and every task field — including assignee and status. Use Save / Update to persist changes, or Cancel to discard unsaved edits.",
  },
  {
    id: "members",
    title: "Team members",
    body: "Open a project and add members with a name, role, and avatar. Only members you add appear on that project's dashboard card. Assign tasks to members from the task assignee field once people exist on the project.",
  },
  {
    id: "activities",
    title: "Project Activities",
    body: "The dashboard shows the five most recent create/update events. Click See More to open the full Activities page with a scrollable history of everything that happened across your projects.",
  },
  {
    id: "recent",
    title: "Recent Projects",
    body: "The dashboard table shows up to five recent projects in a fixed-height list. See More opens All Projects, where you can search, filter by status/priority, and sort the full catalog.",
  },
  {
    id: "schedule",
    title: "Today's Schedule",
    body: "Upcoming milestones from your projects appear here (up to five on the dashboard). See More opens the full Schedule page sorted by due date. Click an item to jump into its project.",
  },
];

const FAQ = [
  {
    q: "Does generating a plan save the project?",
    a: "No. Generation only builds a draft for review. Saving happens when you confirm with Save project.",
  },
  {
    q: "Why don't project cards show team faces?",
    a: "Cards only show members you add on that project's detail page. There are no default placeholder teammates.",
  },
  {
    q: "Where do I edit an existing project?",
    a: "Open it from Recent Projects, All Projects, or a project card's Open link. Edit fields and press Save / Update.",
  },
  {
    q: "What AI provider is used?",
    a: "Project plans are generated with Google Gemini using your GEMINI_API_KEY.",
  },
];

export default function HelpView() {
  return (
    <div className={styles.wrap}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Documentation</p>
        <h1 className={styles.title}>How APM works</h1>
        <p className={styles.lead}>
          A short guide to generating plans from client messages, managing
          tasks and teammates, and using each dashboard panel.
        </p>
        <div className={styles.quickLinks}>
          <Link href="/new-project">Create a project</Link>
          <Link href="/dashboard">Open dashboard</Link>
          <Link href="/projects">Browse projects</Link>
        </div>
      </header>

      <section className={styles.section} aria-labelledby="sections-heading">
        <h2 id="sections-heading" className={styles.sectionTitle}>
          App sections
        </h2>
        <div className={styles.grid}>
          {SECTIONS.map((item) => (
            <article key={item.id} className={styles.card} id={item.id}>
              <h3 className={styles.cardTitle}>{item.title}</h3>
              <p className={styles.cardBody}>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="faq-heading">
        <h2 id="faq-heading" className={styles.sectionTitle}>
          FAQ
        </h2>
        <div className={styles.faq}>
          {FAQ.map((item) => (
            <details key={item.q} className={styles.faqItem}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
