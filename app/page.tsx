import Link from "next/link";
import { getProjects } from "@/lib/content";
import { socials } from "@/lib/personal";
import { posts, mediumProfile } from "@/lib/writing";
import Experience from "@/components/Experience";
import ImpactStories from "@/components/ImpactStories";
import OffTheClock from "@/components/OffTheClock";
import Toolbox from "@/components/Toolbox";
import OpenSource from "@/components/OpenSource";
import ContributionChart from "@/components/ContributionChart";
import styles from "./home.module.css";

export default function HomePage() {
  const projects = getProjects();
  const linkedIn = socials.find((social) => social.label === "LinkedIn");

  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="home-heading">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}><span className={styles.statusDot} aria-hidden="true" />Data Engineer at PhonePe / Bengaluru</p>
          <p className={styles.greeting}>Hi, I&rsquo;m Gokul Arumugam.</p>
          <h1 id="home-heading">I build data<br />pipelines behind<br /><span>India&rsquo;s everyday<br />payments.</span></h1>
          <div className={styles.heroBottom}>
            <p>From chai breaks to rent day, UPI is part of everyday life. At PhonePe, I build the data platforms that keep analytics and ML teams up to speed. Five-plus years in, still trying not to get paged at 3 AM.</p>
            <div className={styles.heroActions}>
              <a className={styles.primaryLink} href="#work">Explore my work <span aria-hidden="true">&#8600;</span></a>
              <a className={styles.textLink} href="#career">The career so far <span aria-hidden="true">&#8595;</span></a>
            </div>
          </div>
        </div>
        <div className={styles.heroSide}>
          <span className={styles.portraitIndex}>NOT AT MY DESK, FOR ONCE</span>
          <figure className={styles.portrait}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/adventure-river.jpg" alt="Gokul by a river in the mountains" width="720" height="900" fetchPriority="high" />
            <figcaption><span>A different kind of stream.</span><span>This one doesn&rsquo;t need Kafka.</span></figcaption>
          </figure>
          <p className={styles.marginNote}>Yes, I do<br /><em>go outside.</em></p>
          <div className={styles.socials} aria-label="Social profiles">
            {socials.map((social) => (
              <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={social.icon} /></svg>
                <span>{social.label}</span><span aria-hidden="true">&#8599;</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <nav className={styles.companyStrip} aria-label="Companies and career entries">
        <p>Where I&rsquo;ve<br />spent my weekdays.</p>
        <a href="#career-phonepe">PhonePe<span>Currently building</span></a>
        <a href="#career-bare-international">Bare International<span>Real-time &amp; analytics</span></a>
        <a href="#career-ttk-services">TTK Services<span>Where it started</span></a>
      </nav>

      <section id="skills" className={styles.section} aria-labelledby="practice-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber} aria-hidden="true">01</span>
          <h2 id="practice-heading">The toolbox.</h2>
          <span className={styles.sectionAside}>Some assembly required</span>
        </div>
        <p className={styles.sectionLead}>The stuff I reach for. Depends on the problem, not the hype.</p>
        <div className={styles.toolbox}><Toolbox /></div>
      </section>

      <ImpactStories />
      <Experience />

      <section id="projects" className={styles.section} aria-labelledby="projects-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber} aria-hidden="true">04</span>
          <h2 id="projects-heading">Apparently, one day job wasn&rsquo;t enough.</h2>
          <Link className={styles.textLink} href="/projects">All projects <span aria-hidden="true">&#8599;</span></Link>
        </div>
        <p className={styles.sectionLead}>Side projects that made it out of the &ldquo;I should build that&rdquo; stage. Code, demos, and the bits I learned the hard way.</p>
        <div className={styles.projectList}>
          {projects.map((project, index) => (
            <Link className={styles.project} href={`/projects/${project.slug}`} key={project.slug}>
              <span className={styles.projectNumber}>0{index + 1}</span>
              <div><h3>{project.metadata.title}</h3><p>{project.metadata.description}</p><span className={styles.projectMetric}>{project.metadata.metric}</span></div>
              <span className={styles.projectArrow} aria-hidden="true">&#8599;</span>
            </Link>
          ))}
        </div>
        <div className={styles.atlas}><OpenSource /></div>
        <div className={styles.activity}>
          <div className={styles.activityHeading}>
            <h3>Some evenings look like this.</h3>
            <a className={styles.textLink} href="https://github.com/GokulArumugam" target="_blank" rel="noopener noreferrer">GitHub activity <span aria-hidden="true">&#8599;</span></a>
          </div>
          <ContributionChart />
        </div>
      </section>

      <section id="writing" className={styles.section} aria-labelledby="writing-heading">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber} aria-hidden="true">05</span>
          <h2 id="writing-heading">Writing it down before I forget.</h2>
          <a className={styles.textLink} href={mediumProfile} target="_blank" rel="noopener noreferrer">On Medium <span aria-hidden="true">&#8599;</span></a>
        </div>
        <div className={styles.writingList}>
          {posts.map((post) => (
            <a href={post.url} key={post.url} className={styles.writingPost} {...(post.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              <span className={styles.postMeta}>{post.date}<span>{post.source}</span></span>
              <h3>{post.title}</h3>
              <span aria-hidden="true">&#8599;</span>
            </a>
          ))}
        </div>
        <Link className={styles.writingArchive} href="/blog">Visit the blog archive <span aria-hidden="true">&#8594;</span></Link>
      </section>

      <div className={`${styles.section} ${styles.offClock}`}>
        <p className={styles.eyebrow}>06 / Not everything needs a dashboard</p>
        <OffTheClock />
      </div>

      <section id="contact" className={styles.contact} aria-labelledby="contact-heading">
        <p className={styles.eyebrow}>07 / Start a conversation</p>
        <div className={styles.contactBody}>
          <h2 id="contact-heading">Talk data to me.<br />Or <em>Formula 1 / basketball.</em></h2>
          <div>
            <p>Got something interesting to build, a pipeline acting up, or a questionable F1 take? I&rsquo;m listening.</p>
            <a className={styles.contactEmail} href="mailto:gokularumugam64@gmail.com">gokularumugam64@gmail.com <span aria-hidden="true">&#8599;</span></a>
            {linkedIn && <a className={styles.textLink} href={linkedIn.href} target="_blank" rel="noopener noreferrer">Or find me on LinkedIn <span aria-hidden="true">&#8599;</span></a>}
          </div>
        </div>
      </section>
    </div>
  );
}
