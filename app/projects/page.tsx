import Link from "next/link";
import { getProjects } from "@/lib/content";

export const metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <section>
      <div className="page-intro">
        <h1>Projects</h1>
        <p>Side projects, written up with the decisions, the failure modes and the parts that broke.</p>
      </div>
      <div className="listing">
        {getProjects().map((project) => (
          <Link href={`/projects/${project.slug}/`} key={project.slug}>
            <span className="listing-meta">{project.metadata.metric}</span>
            <div>
              <strong>{project.metadata.title}</strong>
              <p>{project.metadata.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
