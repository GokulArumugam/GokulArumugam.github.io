/* eslint-disable @next/next/no-img-element */
import { certifications, education, experience } from "@/lib/experience";
import styles from "./Story.module.css";

const months = (from: string, to: string | null) => {
  const [y1, m1] = from.split("-").map(Number);
  const now = new Date();
  const [y2, m2] = to ? to.split("-").map(Number) : [now.getUTCFullYear(), now.getUTCMonth() + 1];
  return (y2 - y1) * 12 + m2 - m1;
};

/** Three jobs as three planks, each as long as it lasted. */
export default function Career() {
  const longest = Math.max(...experience.map((role) => months(role.start, role.end)));
  return (
    <div className={styles.career}>
      <ol>
        {experience.map((role, i) => (
          <li key={role.id} id={`career-${role.id}`}>
            <div className={styles.plank} style={{ width: `${(months(role.start, role.end) / longest) * 100}%` }} data-tone={i}>
              <h3>{role.company}</h3>
              <span>{role.dates}</span>
            </div>
            <p><strong>{role.title}.</strong> {role.summary}</p>
            {role.outcomes.length > 0 && (
              <details>
                <summary>What I did there</summary>
                <ul>{role.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul>
              </details>
            )}
          </li>
        ))}
        <li className={styles.papers}>
          <p>
            <strong>{education.degree}</strong>, {education.school}. Turns out debits equal credits is also a data
            quality check.
          </p>
          <p>
            {certifications.map((item, i) => (
              <span key={item.url}>{i > 0 && " · "}<a className={styles.link} href={item.url} target="_blank" rel="noopener noreferrer">{item.name}</a></span>
            ))}
          </p>
        </li>
      </ol>
      <figure>
        <img src="/images/gokul-river.webp" alt="Gokul in a blue jacket by a river in the mountains" width="760" height="1013" loading="lazy" />
        <figcaption>On leave. Only checked Airflow twice.</figcaption>
      </figure>
    </div>
  );
}
