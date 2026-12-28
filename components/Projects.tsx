/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { getProjects } from "@/lib/content";
import styles from "@/app/home.module.css";

const featured = ["note-taker", "atlas"];

export default function Projects() {
  const rest = getProjects().filter((project) => !featured.includes(project.slug));

  return (
    <section id="projects" className={styles.section} aria-labelledby="projects-heading">
      <h2 id="projects-heading">Side projects</h2>
      <p className={styles.lead}>Built on evenings and weekends, on a laptop with 8 GB of RAM. You learn to appreciate DuckDB.</p>

      <div className={styles.featured}>
        <article>
          <Link className={styles.shot} href="/projects/note-taker/" tabIndex={-1} aria-hidden="true">
            <img className={styles.onLight} src="/images/note-taker-light.webp" alt="" width="1600" height="1000" loading="lazy" />
            <img className={styles.onDark} src="/images/note-taker-dark.webp" alt="" width="1600" height="1000" loading="lazy" />
          </Link>
          <h3><Link href="/projects/note-taker/">Note Taker</Link></h3>
          <p>
            A free macOS app with notes on the left and an architecture board on the right, because I kept losing one
            while looking for the other. Plain Markdown files, Rust core, no account, no network calls.
          </p>
          <p>127 icons included, so the box labelled Kafka can look like Kafka.</p>
          <p className={styles.links}>
            <a className={styles.link} href="https://github.com/GokulArumugam/note-taker/releases/latest" target="_blank" rel="noopener noreferrer">Download for macOS</a>
            <Link className={styles.link} href="/projects/note-taker/">How it works</Link>
          </p>
        </article>

        <article>
          <video className={styles.shot} controls muted preload="none" poster="/videos/atlas-demo-poster.webp" width="1600" height="900" aria-label="Atlas demo recording">
            <source src="/videos/atlas-demo.mp4" type="video/mp4" />
          </video>
          <h3><Link href="/projects/atlas/">Atlas</Link></h3>
          <p>
            Ask your database a question in plain English and get a chart back, unless you&rsquo;re not supposed to see
            the answer. Every query goes through a SQL firewall, per-user rules, masking and an audit log.
          </p>
          <p>In the demo, HR can ask about salaries. Engineering can also ask.</p>
          <p className={styles.links}>
            <a className={styles.link} href="https://atlas-analyst.onrender.com" target="_blank" rel="noopener noreferrer">Try the live demo</a>
            <Link className={styles.link} href="/projects/atlas/">How it works</Link>
          </p>
        </article>
      </div>

      <ul className={styles.rows}>
        {rest.map((project) => (
          <li key={project.slug}>
            <Link href={`/projects/${project.slug}/`}>
              <strong>{project.metadata.title}</strong>
              <span>{project.metadata.description}</span>
              <span className={styles.rowMeta}>{project.metadata.metric}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
