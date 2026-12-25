import CdcStream from "@/components/CdcStream";
import DagRail from "@/components/DagRail";
import Experience from "@/components/Experience";
import ImpactStories from "@/components/ImpactStories";
import OffTheClock from "@/components/OffTheClock";
import OpenSource from "@/components/OpenSource";
import Projects from "@/components/Projects";
import Toolbox from "@/components/Toolbox";
import { email, resume, socials } from "@/lib/personal";
import { mediumProfile, posts } from "@/lib/writing";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <div className={styles.home}>
      <DagRail />
      <div className={styles.content}>
        <section id="top" className={styles.hero} aria-labelledby="home-heading">
          <div className={styles.heroCopy}>
            <h1 id="home-heading">I build the data pipelines behind <em>India&rsquo;s everyday payments.</em></h1>
            <p>
              Hi, I&rsquo;m Gokul, a data engineer at PhonePe in Bengaluru. Five-plus years of batch, streaming and
              &ldquo;quick question, why is this number different from yesterday?&rdquo;
            </p>
            <div className={styles.actions}>
              <a className={styles.primary} href={resume} target="_blank" rel="noopener">Read my resume</a>
              {socials.map((social) => (
                <a key={social.label} className={styles.social} href={social.href} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={social.icon} /></svg>
                  {social.label}
                </a>
              ))}
            </div>
          </div>
          <figure className={styles.portrait}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/gokul-river.webp" alt="Gokul in a blue jacket by a river in the mountains" width="760" height="1013" fetchPriority="high" />
            <figcaption>On leave. Only checked Airflow twice.</figcaption>
          </figure>
          <div className={styles.stream}><CdcStream /></div>
        </section>

        <ImpactStories />

        <section id="open-source" className={styles.section} aria-labelledby="oss-heading">
          <h2 id="oss-heading">Open source</h2>
          <p className={styles.lead}>
            When a tool does something strange I like to go and find out why. Sometimes it&rsquo;s my config. When it
            isn&rsquo;t, I send a fix.
          </p>
          <OpenSource />
        </section>

        <Experience />
        <Projects />

        <section id="skills" className={styles.section} aria-labelledby="skills-heading">
          <h2 id="skills-heading">Tools I work with</h2>
          <Toolbox />
        </section>

        <section id="writing" className={styles.section} aria-labelledby="writing-heading">
          <h2 id="writing-heading">Writing</h2>
          <ul className={styles.rows}>
            {posts.map((post) => (
              <li key={post.url}>
                <a href={post.url} {...(post.source === "Medium" ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <strong>{post.title}</strong>
                  <span className={styles.rowMeta}>{post.date}, {post.source}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.links}>
            <a className={styles.link} href={mediumProfile} target="_blank" rel="noopener noreferrer">More on Medium</a>
          </p>
        </section>

        <section id="off-the-clock" className={styles.section} aria-labelledby="off-heading">
          <h2 id="off-heading">Off the clock</h2>
          <OffTheClock />
        </section>

        <section id="contact" className={styles.section} aria-labelledby="contact-heading">
          <h2 id="contact-heading" className={styles.contactHeading}>Say hi</h2>
          <p className={styles.lead}>
            Work, a pipeline that&rsquo;s misbehaving, or who should have pitted when. Email gets to me fastest.
          </p>
          <a className={styles.email} href={`mailto:${email}`}>{email}</a>
        </section>
      </div>
    </div>
  );
}
