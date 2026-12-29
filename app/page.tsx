/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import AskGokul from "@/components/AskGokul";
import OffTheClock from "@/components/OffTheClock";
import OpenSource from "@/components/OpenSource";
import { Footer } from "@/components/Shell";
import SocialLinks from "@/components/SocialLinks";
import Career from "@/components/game/Career";
import Game from "@/components/game/Game";
import game from "@/components/game/Game.module.css";
import styles from "@/components/game/Rest.module.css";
import { getProjects } from "@/lib/content";
import { FOLLOW, FOUND, LENGTH } from "@/lib/game/timeline";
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
    <Game>
      <header className={game.header}>
        <Link href="/">Gokul Arumugam</Link>
        <nav aria-label="Primary navigation">
          <Link href="/work/">Up close</Link>
          <a href="#more">The rest</a>
          <Link href="/blog/">Blog</Link>
          <a href="#contact">Say hi</a>
        </nav>
      </header>

      <main id="main">
        <section data-set="story" className={game.set} style={{ "--long": LENGTH } as React.CSSProperties} aria-labelledby="home-heading">
          <div className={game.pin}>
            <div className={`${game.copy} ${game.hero}`} data-level="start">
              <h1 id="home-heading">I build the data pipelines behind India&rsquo;s everyday payments.</h1>
              <p>
                Hi, I&rsquo;m Gokul, a data engineer at PhonePe. Currently solving context and knowledge graphs for LLM
                agents, so they can easily navigate a PB-scale data warehouse and answer natural language questions.
                Five-plus years of batch, streaming and &ldquo;quick question, why is this number different from
                yesterday?&rdquo;
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="start">Start the robot</button>
                <SocialLinks />
              </div>
            </div>

            <div className={game.copy} data-level="mariadb">
              <h2>Somebody buys a chai.</h2>
              <p>
                A row lands in one of 150+ MariaDB shards. Debezium reads it out of the log and writes down exactly
                what changed. That happens about 3 TB a day.
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="change">Change a row</button>
              </div>
            </div>

            <div className={game.copy} data-level="kafka">
              <h2>Kafka gives it a number.</h2>
              <p>
                Everything waits its turn here, in order. One of our Spark jobs used to count these rows
                anyway, which came to 650+ executor-hours a day at peak. The number was right there.
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="produce">Send one more</button>
              </div>
            </div>

            <div className={game.copy} data-level="spark">
              <h2>Spark does the heavy lifting.</h2>
              <p>
                It lands everything in 400+ Hive tables. When somebody adds a column on a Friday evening, the table
                grows one too, and my Friday stays as it was.
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="alter">Add a column</button>
              </div>
            </div>

            <div className={game.copy} data-level="airflow">
              <h2>Red squares happen.</h2>
              <p>
                Airflow just tries again. I wanted that for our 200+ streaming jobs too, so I wrote a service that
                notices when one dies and restarts it. 30 manual restarts a week became almost none.
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="break">Break something</button>
                <span data-broken="">Go on.</span>
              </div>
            </div>

            <div className={game.copy} data-level="nomap">
              <h2>Then an AI agent walks in.</h2>
              <p>
                &ldquo;What did I spend on chai last week?&rdquo; It can read every table here. It just can&rsquo;t
                tell payments_final from tmp_final_v2, and it&rsquo;s too confident to ask.
              </p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="guess">Let it guess</button>
              </div>
            </div>

            <div className={game.copy} data-level="warehouse" data-part={`0,${FOLLOW}`}>
              <h2>So I&rsquo;m giving it a map.</h2>
              <p>
                What the tables are called, what they mean and which columns join: a knowledge graph over the whole
                warehouse. This is what I&rsquo;m working on now. Pull a table, if you like.
              </p>
            </div>

            <div className={game.copy} data-level="warehouse" data-part={`${FOLLOW},${FOUND}`}>
              <h2>Now it just follows the keys.</h2>
              <p>Customer, payment, merchant, category. No guessing.</p>
            </div>

            <div className={game.copy} data-level="warehouse" data-part={`${FOUND},1`}>
              <h2>₹140. Seven chais.</h2>
              <p>
                It gets in through an MCP server I built. It runs as you, it can only read, and it writes everything
                down. 60+ people use it, and ad-hoc requests are down 20%.
              </p>
            </div>
          </div>
        </section>

        <div className={`${styles.rest} ${game.rest}`} id="more">
          <section className={styles.block} aria-labelledby="ask-heading">
            <h2 id="ask-heading">The agent is busy. Ask me instead.</h2>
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

        <section id="skills" data-set="tools" className={`${game.set} ${game.tools}`} style={{ "--long": 1 } as React.CSSProperties} aria-labelledby="tools-heading">
          <div className={game.pin}>
            <div className={game.copy}>
              <h2 id="tools-heading">Tools I work with</h2>
              <p>Handle with care, or don&rsquo;t. Most of them have been through a migration.</p>
              <div className={game.actions}>
                <button type="button" className={game.button} data-act="shake">Shake the box</button>
                <Link className={game.link} href="/work/#skills">Read them as a list</Link>
              </div>
            </div>
          </div>
        </section>

        <div className={`${styles.rest} ${game.rest}`}>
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

        <section id="contact" data-set="end" className={`${game.set} ${game.end}`} style={{ "--long": 1 } as React.CSSProperties} aria-labelledby="contact-heading">
          <div className={game.pin}>
            <div className={game.copy}>
              <h2 id="contact-heading">Wanna say hi?</h2>
              <a href={`mailto:${email}`}>{email}</a>
            </div>
          </div>
        </section>
      </main>
      <div className={styles.foot}><Footer /></div>
    </Game>
  );
}
