import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-intro">
      <h1>0 rows returned</h1>
      <p>This page was never written, or I renamed it and forgot who was reading from it downstream.</p>
      <p><Link className="link" href="/">Back to the home page</Link></p>
    </section>
  );
}
