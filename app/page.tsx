/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import AskGokul from "@/components/AskGokul";
import OffTheClock from "@/components/OffTheClock";
import OpenSource from "@/components/OpenSource";
import { Footer } from "@/components/Shell";
import SocialLinks from "@/components/SocialLinks";
import Career from "@/components/story/Career";
import Lost from "@/components/lost/Lost";
import lost from "@/components/lost/Lost.module.css";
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
    <Lost>
      <header className={lost.header}>
        <Link href="/">Gokul Arumugam</Link>
        <nav aria-label="Primary navigation">
          <Link href="/work/">Up close</Link>
          <a href="#more">The rest</a>
          <Link href="/blog/">Blog</Link>
          <a href="#contact">Say hi</a>
        </nav>
      </header>

      <main id="main">
        <section data-set="story" className={lost.set} style={{ "--long": 15 } as React.CSSProperties} aria-labelledby="home-heading">
          <div className={lost.pin}>
            <div className={`${lost.copy} ${lost.hero}`} data-beat="-1,0.062" data-stop="hero">
              <h1 id="home-heading">I build the data pipelines behind India&rsquo;s everyday payments.</h1>
              <p>
                Hi, I&rsquo;m Gokul, a data engineer at PhonePe. Currently solving context and knowledge graphs for LLM
                agents, so they can easily navigate a PB-scale data warehouse and answer natural language questions.
                Five-plus years of batch, streaming and &ldquo;quick question, why is this number different from
                yesterday?&rdquo;
              </p>
              <div className={lost.actions}>
                <button type="button" className={lost.button} data-act="send">Send the agent in</button>
                <SocialLinks />
              </div>
            </div>

            <div className={lost.copy} data-beat="0.062,0.19" data-stop="agent">
              <h2>This is an AI agent. It has one question.</h2>
              <p>
                &ldquo;What did I spend on chai last week?&rdquo; The answer is in this warehouse. Nobody told it how
                big the warehouse is.
              </p>
            </div>

            <div className={lost.copy} data-beat="0.19,0.36" data-stop="delivery">
              <h2>It never stops filling up.</h2>
              <p>
                About 3 TB of changes a day, out of 150+ MariaDB shards and into 400+ Hive tables. That belt is my
                pipeline. It keeps moving when somebody changes the shape of the boxes on a Friday.
              </p>
            </div>

            <div className={lost.copy} data-beat="0.36,0.55" data-stop="labels">
              <h2>Everything has a label. That&rsquo;s the problem.</h2>
              <p>payments, payments_v2, payments_final. The agent can read every one of them, and it&rsquo;s still lost.</p>
              <div className={lost.actions}>
                <button type="button" className={lost.button} data-act="guess">Let it guess</button>
                <span>It&rsquo;s very confident.</span>
              </div>
            </div>

            <div className={lost.copy} data-beat="0.55,0.715" data-stop="jobs">
              <h2>Things fall over. They get back up.</h2>
              <p>
                200+ streaming jobs keep the place running. A service I wrote notices when one dies and starts it
                again. We went from 30 manual restarts a week to almost none.
              </p>
              <div className={lost.actions}>
                <button type="button" className={lost.button} data-act="topple">Push the first one</button>
                <span data-fallen="">Go on.</span>
              </div>
            </div>

            <div className={lost.copy} data-beat="0.715,0.84" data-stop="map">
              <h2>So I&rsquo;m turning the lights on.</h2>
              <p>
                What things are called, where they live and how they join: a knowledge graph, so the agent can see where
                it&rsquo;s going. This is what I&rsquo;m working on now.
              </p>
              <div className={lost.actions}>
                <button type="button" className={lost.button} data-act="lights">Pull the cord</button>
              </div>
            </div>

            <div className={lost.copy} data-beat="0.84,0.945" data-stop="map">
              <h2>Now it just follows the tape.</h2>
              <p>Customer, payment, merchant, category. No guessing.</p>
            </div>

            <div className={lost.copy} data-beat="0.945,2" data-stop="map">
              <h2>₹140. Seven chais.</h2>
              <p>
                It gets in through an MCP server I built. It runs as you, it can only read, and it writes everything
                down. 60+ people use it, and ad-hoc requests are down 20%.
              </p>
            </div>
          </div>
        </section>

        <div className={`${styles.rest} ${lost.rest}`} id="more">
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

        <section id="skills" data-set="tools" className={`${lost.set} ${lost.tools}`} style={{ "--long": 1 } as React.CSSProperties} aria-labelledby="tools-heading">
          <div className={lost.pin}>
            <div className={lost.copy}>
              <h2 id="tools-heading">Tools I work with</h2>
              <p>Handle with care, or don&rsquo;t. Most of them have been through a migration.</p>
              <div className={lost.actions}>
                <button type="button" className={lost.button} data-act="shake">Shake the shelf</button>
                <Link className={lost.link} href="/work/#skills">Read them as a list</Link>
              </div>
            </div>
          </div>
        </section>

        <div className={`${styles.rest} ${lost.rest}`}>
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

        <section id="contact" data-set="end" className={`${lost.set} ${lost.end}`} style={{ "--long": 1 } as React.CSSProperties} aria-labelledby="contact-heading">
          <div className={lost.pin}>
            <div className={lost.copy}>
              <h2 id="contact-heading">Wanna say hi?</h2>
              <a href={`mailto:${email}`}>{email}</a>
            </div>
          </div>
        </section>
      </main>
      <div className={styles.foot}><Footer /></div>
    </Lost>
  );
}
