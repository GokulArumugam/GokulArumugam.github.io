import type { Metadata } from "next";
import localFont from "next/font/local";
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

// Archivo has no rupee sign in its Latin file, and this site needs one more than most.
const rupee = localFont({ src: "./fonts/rupee.woff2", weight: "100 900", variable: "--font-rupee", adjustFontFallback: false, declarations: [{ prop: "font-stretch", value: "62% 125%" }] });

const description = "Data engineer at PhonePe building context and knowledge graphs, so LLM agents can navigate a PB-scale warehouse. MCP, RAG, streaming, and open source fixes in DuckDB and Debezium.";

export const metadata: Metadata = {
  metadataBase: new URL("https://gokul-arumugam.vercel.app"),
  title: { default: "Gokul Arumugam, AI Data Engineer", template: "%s | Gokul Arumugam" },
  description,
  openGraph: {
    title: "Gokul Arumugam, AI Data Engineer",
    description,
    type: "website",
    images: [{ url: "/images/og.jpg", width: 1200, height: 630, alt: "A small robot standing on a database table, with Kafka, Spark, Airflow, Debezium, MariaDB and Hive logos around it. Gokul Arumugam, AI data engineer." }],
  },
  twitter: { card: "summary_large_image" },
};

const themeScript = `(function(){var t;try{t=localStorage.getItem('color-theme')}catch(e){}document.documentElement.dataset.theme=t==='dark'?'dark':'light'})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${rupee.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
