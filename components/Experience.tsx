import { certifications, education, experience } from "@/lib/experience";
import styles from "@/app/home.module.css";

export default function Experience() {
  // This server component is statically rendered: Present ends at the build date.
  const now = new Date();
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
      <h2 id="career-heading">How I got here</h2>
      <p className={styles.lead}>
        Commerce degree, then SQL and dashboards, then a growing suspicion that the interesting problems were all
        upstream of the dashboard.
      </p>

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
          {experience.map((role, index) => {
            const x = position(Date.parse(`${role.start}-01T00:00:00Z`));
            const right = position(role.end ? Date.parse(`${role.end}-01T00:00:00Z`) : end);
            const y = 61 + index * 62;
            return (
              <g key={role.id}>
                <text x="0" y={y + 22} className={styles.chartCompany}>{role.company}</text>
                <rect x={x} y={y} width={right - x} height="34" rx="2" className={role.end ? styles.chartBar : styles.chartBarCurrent} />
                <text x={x + 12} y={y + 22} className={styles.chartBarLabel}>{role.title.split(",")[0]}</text>
              </g>
            );
          })}
          <line x1={chartLeft + chartWidth} x2={chartLeft + chartWidth} y1="39" y2="220" className={styles.chartToday} />
        </svg>
      </figure>

      <ol className={styles.careerList}>
        {experience.map((role) => (
          <li key={role.id} id={`career-${role.id}`}>
            <div className={styles.careerMeta}>
              <p>{role.dates}</p>
              <p>{role.location}</p>
            </div>
            <div>
              <h3>{role.company}</h3>
              <p className={styles.roleTitle}>{role.title}</p>
              <p>{role.summary}</p>
              {role.outcomes.length > 0
                ? <ul>{role.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul>
                : <p><a className={styles.link} href="#work">All of that is in the section above</a></p>}
            </div>
          </li>
        ))}
      </ol>

      <div className={styles.credentials}>
        <div>
          <h3>Certifications</h3>
          <ul>
            {certifications.map((certificate) => (
              <li key={certificate.url}>
                <a className={styles.link} href={certificate.url} target="_blank" rel="noopener noreferrer">{certificate.name}</a>
                <span>{certificate.issuer}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Education</h3>
          <p>{education.degree}<br />{education.school}</p>
          <p>Turns out debits equal credits is also a data quality check.</p>
        </div>
      </div>
    </section>
  );
}
