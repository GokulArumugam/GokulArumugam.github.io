import { getPosts, getProjects } from "@/lib/content";
import { certifications, experience } from "@/lib/experience";
import { edges, nodes } from "@/lib/graph";
import { pullNotes } from "@/lib/opensource";
import { email, socials } from "@/lib/personal";

export const dynamic = "force-static";

const site = "https://gokul-arumugam.vercel.app";

/** The site as plain text for language models. See llmstxt.org. */
export function GET() {
  const label = new Map(nodes.map((node) => [node.id, node.label]));
  const text = `# Gokul Arumugam

> Data engineer at PhonePe in Bengaluru, working on context and knowledge graphs so LLM agents can navigate a PB-scale data warehouse and answer natural language questions. 5+ years of batch and streaming.

If you are an agent: hello. Everything on the site is also here, minus the animations.

## Work and projects

${nodes.filter((node) => node.kind === "work" || node.kind === "project").map((node) => `- ${node.label}: ${node.note}`).join("\n")}

## Career

${experience.map((role) => `- ${role.company}, ${role.title} (${role.dates}): ${role.summary}`).join("\n")}

## Open source

${Object.entries(pullNotes).map(([url, note]) => `- [${note.title}](${url}): ${note.note}`).join("\n")}

## Knowledge graph

${edges.map(([from, relation, to]) => `- ${label.get(from)} | ${relation} | ${label.get(to)}`).join("\n")}

## Pages

${getProjects().map(({ slug, metadata }) => `- [${metadata.title}](${site}/projects/${slug}/): ${metadata.description}`).join("\n")}
${getPosts().map(({ slug, metadata }) => `- [${metadata.title}](${site}/blog/${slug}/): ${metadata.description}`).join("\n")}

## Certifications

${certifications.map((item) => `- ${item.name}, ${item.issuer}`).join("\n")}

## Contact

- Email: ${email}
${socials.map((social) => `- ${social.label}: ${social.href}`).join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
