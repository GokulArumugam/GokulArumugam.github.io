import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { socials } from "@/lib/personal";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

const sans = localFont({
  src: "./fonts/archivo.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const mono = localFont({
  src: [
    { path: "./fonts/dm-mono-400.woff2", weight: "400" },
    { path: "./fonts/dm-mono-500.woff2", weight: "500" },
  ],
  variable: "--font-dm-mono",
  preload: false,
});

const description = "Data engineer at PhonePe building context and knowledge graphs, so LLM agents can navigate a PB-scale warehouse. MCP, RAG, streaming, and open source fixes in DuckDB and Debezium.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gokularumugam.github.io"),
  title: { default: "Gokul Arumugam, AI Data Engineer", template: "%s | Gokul Arumugam" },
  description,
  openGraph: {
    title: "Gokul Arumugam, AI Data Engineer",
    description,
    type: "website",
    images: [{ url: "/images/og.jpg", width: 1200, height: 630, alt: "Gokul Arumugam. I help AI agents find their way around petabytes of payments data." }],
  },
  twitter: { card: "summary_large_image" },
};

const themeScript = `(function(){var t;try{t=localStorage.getItem('color-theme')}catch(e){}document.documentElement.dataset.theme=t==='dark'?'dark':'light'})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const built = new Date();
  const stamp = built.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="shell">
          <header className="site-header">
            <Link className="wordmark" href="/">Gokul Arumugam</Link>
            <nav aria-label="Primary navigation">
              <Link href="/#work">Work</Link>
              <Link href="/#open-source">Open source</Link>
              <Link href="/projects/">Projects</Link>
              <Link href="/blog/">Blog</Link>
            </nav>
            <ThemeToggle />
          </header>
          <main id="main">{children}</main>
          <footer>
            <span>Last successful run: <time dateTime={built.toISOString()}>{stamp} IST</time></span>
            <a href="/llms.txt">Are you an agent? Read /llms.txt</a>
            <span className="footer-links">
              {socials.map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label}>
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={social.icon} /></svg>
                </a>
              ))}
            </span>
          </footer>
        </div>
      </body>
    </html>
  );
}
