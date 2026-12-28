import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import SocialLinks from "@/components/SocialLinks";

/** Header and footer for every page except the home page, which has its own. */
export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="site-header">
        <Link className="wordmark" href="/">Gokul Arumugam</Link>
        <nav aria-label="Primary navigation">
          <Link href="/work/">Up close</Link>
          <Link href="/projects/">Projects</Link>
          <Link href="/blog/">Blog</Link>
          <Link href="/#contact">Say hi</Link>
        </nav>
        <ThemeToggle />
      </header>
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}

export function Footer() {
  const built = new Date();
  const stamp = built.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return (
    <footer>
      <span>Last successful run: <time dateTime={built.toISOString()}>{stamp} IST</time></span>
      <a href="/llms.txt">Are you an agent? Read /llms.txt</a>
      <SocialLinks />
    </footer>
  );
}
