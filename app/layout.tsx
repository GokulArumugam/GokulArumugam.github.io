import type { Metadata } from "next";
import Link from "next/link";
import { socials } from "@/lib/personal";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://gokularumugam.github.io"),
  title: "Gokul Arumugam — Data Engineer",
  description: "Data engineer at PhonePe building reliable streaming systems and data platforms. Explore my work, career, open-source projects, and engineering notes.",
  openGraph: {
    title: "Gokul Arumugam | Data Engineer",
    description: "I build data pipelines behind India's everyday payments. Data platforms at PhonePe, open-source projects, and life outside the terminal.",
    type: "website",
    images: [{ url: "/images/adventure-river.jpg", alt: "Gokul by a river in the mountains" }],
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t='light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="site-shell">
          <header className="site-header">
            <Link className="wordmark" href="/"><span className="wordmark-symbol" aria-hidden="true">g.</span>Gokul Arumugam</Link>
            <nav aria-label="Primary navigation">
              <Link href="/#work">Work</Link>
              <Link href="/#career">Career</Link>
              <Link href="/projects">Projects</Link>
              <Link href="/blog">Blog</Link>
              <Link className="nav-contact" href="/#contact">Let&apos;s talk <span aria-hidden="true">&#8599;</span></Link>
              <ThemeToggle />
            </nav>
          </header>
          <main id="main">{children}</main>
          <footer>
            <span>Built with curiosity, data, and an unreasonable number of SQL queries.</span>
            <span className="footer-links">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                  <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d={s.icon} />
                  </svg>
                </a>
              ))}
            </span>
          </footer>
        </div>
      </body>
    </html>
  );
}
