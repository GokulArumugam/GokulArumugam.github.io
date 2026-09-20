import { certifications, education, experience } from "@/lib/experience";
import styles from "@/app/home.module.css";

export default function Experience() {
  // This server component is statically rendered: Present ends at the build date.
  const now = new Date();
  const recentFirst = [...experience].sort((a, b) => b.start.localeCompare(a.start));
  const start = Math.min(...experience.map((role) => Date.parse(`${role.start}-01T00:00:00Z`)));
  const end = now.getTime();
  const chartLeft = 200;
  const chartWidth = 760;
  const position = (date: number) => chartLeft + ((date - start) / (end - start)) * chartWidth;
  const years = Array.from(
    { length: now.getUTCFullYear() - new Date(start).getUTCFullYear() },
    (_, index) => new Date(start).getUTCFullYear() + index + 1,
  );
  const asOf = now.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <section id="career" className={styles.section} aria-labelledby="career-heading">
      <div className={styles.sectionHeading}>
        <span className={styles.sectionNumber} aria-hidden="true">03</span>
        <h2 id="career-heading">How I got here.</h2>
        <span className={styles.sectionAside}>Nov 2020 to today</span>
      </div>
      <div className={styles.sectionIntro}>
        <p className={styles.largeIntro}>Commerce degree.<br />Slight detour into data.</p>
        <p>I started with SQL and dashboards, then got curious about everything upstream. A few years later, here we are. Most recent stop first.</p>
      </div>

      <figure className={styles.careerChart}>
        <svg viewBox="0 0 1000 245" role="img" aria-labelledby="career-chart-title career-chart-description">
          <title id="career-chart-title">{`Career duration, November 2020 to ${asOf}`}</title>
          <desc id="career-chart-description">Most recent role first. Bars are proportional to time: PhonePe, December 2024 to the build date; Bare International, November 2022 to December 2024; TTK Services, November 2020 to November 2022. Full role details follow in the same order.</desc>
          {years.map((year) => {
            const x = position(Date.UTC(year, 0, 1));
            return (
              <g key={year}>
                <line x1={x} x2={x} y1="39" y2="220" className={styles.chartRule} />
                <text x={x} y="23" textAnchor="middle" className={styles.chartYear}>{year}</text>
              </g>
            );
          })}
          {recentFirst.map((role, index) => {
            const x = position(Date.parse(`${role.start}-01T00:00:00Z`));
            const right = position(role.end ? Date.parse(`${role.end}-01T00:00:00Z`) : end);
            const y = 61 + index * 62;
            return (
              <g key={role.id}>
                <text x="0" y={y + 22} className={styles.chartCompany}>{role.company}</text>
                <rect x={x} y={y} width={right - x} height="34" rx="2" className={role.end ? styles.chartBar : styles.chartBarCurrent} />
                <text x={x + 12} y={y + 22} className={styles.chartBarLabel}>{role.title}</text>
              </g>
            );
          })}
          <line x1={chartLeft + chartWidth} x2={chartLeft + chartWidth} y1="39" y2="220" className={styles.chartToday} />
        </svg>
        <figcaption>Latest chapter first. Bar lengths show time in each role, through <time dateTime={now.toISOString().slice(0, 10)}>{asOf}</time>.</figcaption>
      </figure>

      <ol className={styles.careerList}>
        {recentFirst.map((role, index) => (
          <li key={role.id} id={`career-${role.id}`} className={styles.careerEntry}>
            <div className={styles.careerMeta}>
              <span className={styles.eyebrow}>Chapter 0{recentFirst.length - index}{!role.end && " / Current"}</span>
              <p>{role.dates}</p>
              <span>{role.location}</span>
            </div>
            <article>
              <h3>{role.company}<span>{role.title}</span></h3>
              <p className={styles.roleFocus}>{role.focus}</p>
              <ul>{role.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul>
              {!role.end && <a className={styles.textLink} href="#work">Explore the case studies <span aria-hidden="true">&#8599;</span></a>}
            </article>
          </li>
        ))}
      </ol>

      <div className={styles.credentials}>
        <div>
          <h3 className={styles.eyebrow}>The starting point</h3>
          <p className={styles.degree}>{education.degree}</p>
          <p>{education.school}<br />{education.location}</p>
        </div>
        <div>
          <h3 className={styles.eyebrow}>Continued learning</h3>
          <ul>{certifications.map((certificate) => <li key={certificate}>{certificate}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
