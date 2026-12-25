import Link from "next/link";
import { formatDate, getPosts } from "@/lib/content";
import { mediumProfile } from "@/lib/writing";

export const metadata = { title: "Blog" };

export default function BlogPage() {
  return (
    <section>
      <div className="page-intro">
        <h1>Blog</h1>
        <p>Longer notes from building things. The older ones are <a className="link" href={mediumProfile} target="_blank" rel="noopener noreferrer">on Medium</a>.</p>
      </div>
      <div className="listing">
        {getPosts().map((post) => (
          <Link href={`/blog/${post.slug}/`} key={post.slug}>
            <span className="listing-meta">{formatDate(post.metadata.date)}</span>
            <div>
              <strong>{post.metadata.title}</strong>
              <p>{post.metadata.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
