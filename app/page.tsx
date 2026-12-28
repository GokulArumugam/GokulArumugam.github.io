/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import AskGokul from "@/components/AskGokul";
import OffTheClock from "@/components/OffTheClock";
import OpenSource from "@/components/OpenSource";
import { Footer } from "@/components/Shell";
import SocialLinks from "@/components/SocialLinks";
import Career from "@/components/story/Career";
import Story from "@/components/story/Story";
import styles from "@/components/story/Story.module.css";
import { getProjects } from "@/lib/content";
import { email } from "@/lib/personal";
import { mediumProfile, posts } from "@/lib/writing";

const fixes = [
  { before: "60 min", after: "35 min", text: "A Spark job was counting rows Kafka had already numbered. Reading the offsets gives back 650+ executor-hours a day at peak." },
  { after: "4 to 5", text: "Issues caught per cycle by an Airflow check that compares the MariaDB shards with Hive, before anyone sends a screenshot." },
  { after: "Half", text: "Of the hot storage, gone. Old Hive data moves to Azure Blob and the temp tables are finally temporary." },
  { after: "−30%", text: "On-call queries, after a chatbot learned to read Slack, Confluence and Grafana. The answer was usually in Slack." },
];

const featured = ["note-taker", "atlas"];

export default function HomePage() {
  const rest = getProjects().filter((project) => !featured.includes(project.slug));
  return (
    <Story>
      <header className={styles.header}>
        <Link href="/">Gokul Arumugam</Link>
        <nav aria-label="Primary navigation">
          <Link href="/work/">Up close</Link>
          <a href="#more">The rest</a>
          <Link href="/blog/">Blog</Link>
          <a href="#contact">Say hi</a>
        </nav>
      </header>

      <main id="main">
        <section data-floor="street" className={styles.floor} data-tone="ink" style={{ "--ground": "#ffb81a", "--long": 1.7 } as React.CSSProperties} aria-labelledby="home-heading">
          <div className={styles.pin}>
            <div className={`${styles.copy} ${styles.hero}`}>
              <h1 id="home-heading">I build the data pipelines behind India&rsquo;s everyday payments.</h1>
              <p>
                Hi, I&rsquo;m Gokul, a data engineer at PhonePe. Currently solving context and knowledge graphs for LLM
                agents, so they can easily navigate a PB-scale data warehouse and answer natural language questions.
                Five-plus years of batch, streaming and &ldquo;quick question, why is this number different from
                yesterday?&rdquo;
              </p>
              <div className={styles.actions}>
                <button type="button" className={styles.button} data-act="pay">Pay ₹20 for chai</button>
                <SocialLinks />
              </div>
            </div>
          </div>
        </section>

        <section data-floor="everyone" className={styles.floor} data-tone="milk" style={{ "--ground": "#0b6e4f", "--long": 2.8 } as React.CSSProperties}>
          <div className={styles.pin}>
            <div className={styles.copy} data-beat="0,0.48">
              <h2>You just paid ₹20 for chai.</h2>
              <p>It took a second and you&rsquo;ve already forgotten it.</p>
            </div>
            <div className={styles.copy} data-beat="0.48,2">
              <h2>So did everybody else.</h2>
              <p>
                Autos, rent, onions, one very expensive Goa trip. Every one of them becomes a row in a database, and
                somebody has to go and pick them all up.
              </p>
            </div>
          </div>
        </section>

        <section data-floor="pipeline" className={styles.floor} data-tone="milk" style={{ "--ground": "#2742d1", "--long": 3 } as React.CSSProperties}>
          <div className={styles.pin}>
            <div className={styles.copy}>
              <h2>Picking them up is my job.</h2>
              <p>
                About 3 TB of changes a day, out of 150+ MariaDB shards and into 400+ Hive tables. It has to keep
                moving when somebody changes a schema on a Friday.
              </p>
              <div className={styles.actions}>
                <button type="button" className={styles.button} data-act="alter"><code>ALTER TABLE</code></button>
                <span>Go on. It&rsquo;s Friday.</span>
              </div>
            </div>
          </div>
        </section>

        <section data-floor="jobs" className={styles.floor} data-tone="ink" style={{ "--ground": "#bfe3f5", "--long": 2.4 } as React.CSSProperties}>
          <div className={styles.pin}>
            <div className={`${styles.copy} ${styles.wide}`}>
              <h2>Things fall over. They get back up.</h2>
              <div>
                <p>
                  200+ streaming jobs keep it moving. A service I wrote notices when one dies and starts it again. We
                  went from 30 manual restarts a week to almost none.
                </p>
                <div className={styles.actions}>
                  <button type="button" className={styles.button} data-act="topple">Knock some over</button>
                  <span data-fallen="">Or just run into them.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section data-floor="warehouse" className={styles.floor} data-tone="milk" style={{ "--ground": "#07090c", "--long": 3.2 } as React.CSSProperties}>
          <div className={styles.pin}>
            <div className={styles.copy} data-beat="0,0.44">
              <h2>Then it lands here.</h2>
              <p>400+ tables, petabytes deep. Your chai is in there somewhere. Go on, dig.</p>
            </div>
            <div className={styles.copy} data-beat="0.44,2">
              <h2>Ask an AI agent and it picks one.</h2>
              <p>Very confidently. It has seen the table names and nothing else.</p>
            </div>
          </div>
        </section>

        <section data-floor="map" className={styles.floor} data-tone="ink" style={{ "--ground": "#d3f2df", "--long": 4.6 } as React.CSSProperties}>
          <div className={styles.pin}>
            <div className={styles.copy} data-beat="0,0.38">
              <h2>So I&rsquo;m giving it a map.</h2>
              <p>
                What things are called, where they live and how they join. A knowledge graph, so an agent can walk to
                the answer. This is what I&rsquo;m working on now. Pull on it, it holds.
              </p>
            </div>
            <div className={styles.copy} data-beat="0.38,0.82">
              <p className={styles.asked}>&ldquo;How much was that chai?&rdquo;</p>
              <p>Customer. Payment. Merchant. Category. No guessing, it just follows the string.</p>
            </div>
            <div className={styles.copy} data-beat="0.82,2">
              <h2>There it is. ₹20.</h2>
              <p>
                The agent gets in through an MCP server I built. It runs as you, it can only read, and it writes
                everything down. 60+ people use it, and ad-hoc requests are down 20%.
              </p>
            </div>
          </div>
        </section>

        <div className={styles.rest} id="more">
          <section className={styles.block} aria-labelledby="ask-heading">
            <h2 id="ask-heading">That was one row. Ask me about the rest.</h2>
            <AskGokul />
          </section>

          <section className={styles.block} aria-labelledby="fixes-heading">
            <h2 id="fixes-heading">Also fixed along the way</h2>
            <ul className={styles.fixes}>
              {fixes.map((fix) => (
                <li key={fix.after}>
                  <p className={styles.figure}>{fix.before && <s>{fix.before}</s>} {fix.after}</p>
                  <p>{fix.text}</p>
                </li>
              ))}
            </ul>
            <p><Link className={styles.link} href="/work/">See all of it up close, with working demos</Link></p>
          </section>

          <section id="open-source" className={styles.block} aria-labelledby="oss-heading">
            <h2 id="oss-heading">Open source</h2>
            <p className={styles.lead}>
              When a tool does something strange I like to go and find out why. Sometimes it&rsquo;s my config. When it
              isn&rsquo;t, I send a fix.
            </p>
            <OpenSource />
          </section>

          <section id="career" className={styles.block} aria-labelledby="career-heading">
            <h2 id="career-heading">How I got here</h2>
            <Career />
          </section>
        </div>

        <section id="skills" data-floor="tools" className={`${styles.floor} ${styles.pit}`} data-tone="milk" style={{ "--ground": "#2742d1", "--long": 1 } as React.CSSProperties} aria-labelledby="tools-heading">
          <div className={styles.pin}>
            <div className={styles.copy}>
              <h2 id="tools-heading">Tools I work with</h2>
              <p>Throw them around. That&rsquo;s roughly how a migration feels.</p>
              <div className={styles.actions}>
                <button type="button" className={styles.button} data-act="shake">Shake the box</button>
                <Link className={styles.link} href="/work/#skills">Read them as a list</Link>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.rest}>
          <section id="projects" className={styles.block} aria-labelledby="projects-heading">
            <h2 id="projects-heading">Side projects</h2>
            <div className={styles.projects}>
              <article>
                <Link href="/projects/note-taker/"><img src="/images/note-taker-light.webp" alt="Note Taker, with notes on the left and a diagram on the right" width="1600" height="1000" loading="lazy" /></Link>
                <h3><Link href="/projects/note-taker/">Note Taker</Link></h3>
                <p>
                  A free macOS app with notes on the left and an architecture board on the right, because I kept losing
                  one while looking for the other. Plain Markdown files, Rust core, no account.
                </p>
                <p><a className={styles.link} href="https://github.com/GokulArumugam/note-taker/releases/latest" target="_blank" rel="noopener noreferrer">Download for macOS</a></p>
              </article>
              <article>
                <video controls muted preload="none" poster="/videos/atlas-demo-poster.webp" width="1600" height="900" aria-label="Atlas demo recording">
                  <source src="/videos/atlas-demo.mp4" type="video/mp4" />
                </video>
                <h3><Link href="/projects/atlas/">Atlas</Link></h3>
                <p>
                  Ask your database a question and get a chart back, unless you&rsquo;re not supposed to see the answer.
                  In the demo, HR can ask about salaries. Engineering can also ask.
                </p>
                <p><a className={styles.link} href="https://atlas-analyst.onrender.com" target="_blank" rel="noopener noreferrer">Try the live demo</a></p>
              </article>
            </div>
            <ul className={styles.rows}>
              {rest.map((project) => (
                <li key={project.slug}>
                  <Link href={`/projects/${project.slug}/`}><strong>{project.metadata.title}</strong><span>{project.metadata.metric}</span></Link>
                </li>
              ))}
            </ul>
          </section>

          <section id="writing" className={styles.block} aria-labelledby="writing-heading">
            <h2 id="writing-heading">Writing</h2>
            <ul className={styles.rows}>
              {posts.slice(0, 4).map((post) => (
                <li key={post.url}>
                  <a href={post.url} {...(post.source === "Medium" ? { target: "_blank", rel: "noopener noreferrer" } : {})}><strong>{post.title}</strong><span>{post.date}</span></a>
                </li>
              ))}
            </ul>
            <p><a className={styles.link} href={mediumProfile} target="_blank" rel="noopener noreferrer">More on Medium</a></p>
          </section>

          <section id="off-the-clock" className={styles.block} aria-labelledby="off-heading">
            <h2 id="off-heading">Off the clock</h2>
            <OffTheClock />
          </section>
        </div>

        <section id="contact" data-floor="end" className={styles.floor} data-tone="ink" style={{ "--ground": "#ffb81a", "--long": 1 } as React.CSSProperties} aria-labelledby="contact-heading">
          <div className={styles.pin}>
            <div className={`${styles.copy} ${styles.bye}`}>
              <h2 id="contact-heading">Wanna say hi?</h2>
              <a href={`mailto:${email}`}>{email}</a>
            </div>
          </div>
        </section>
      </main>
      <div className={styles.foot}><Footer /></div>
    </Story>
  );
}
