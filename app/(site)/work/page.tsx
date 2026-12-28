import type { Metadata } from "next";
import CdcStream from "@/components/CdcStream";
import ImpactStories from "@/components/ImpactStories";
import Toolbox from "@/components/Toolbox";
import styles from "@/app/home.module.css";

export const metadata: Metadata = {
  title: "Up close",
  description: "Working sketches of the pipelines, the MCP server, the on-call chatbot and the context graph.",
};

export default function WorkPage() {
  return (
    <>
      <div className="page-intro">
        <h1>Up close</h1>
        <p>The home page tells it with toys. Here is the same work with the labels on, and most of it can be poked.</p>
      </div>
      <CdcStream />
      <ImpactStories />
      <section id="skills" className={styles.section} aria-labelledby="skills-heading">
        <h2 id="skills-heading">Tools I work with</h2>
        <Toolbox />
      </section>
    </>
  );
}
