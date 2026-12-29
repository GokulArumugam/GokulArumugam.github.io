"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Game as Engine } from "@/lib/game/engine";
import { pointIn, strip } from "@/lib/game/timeline";
import { logos } from "@/lib/tools";
import styles from "./Game.module.css";

/** Logos that get cut out in 3D, so the engine needs the drawing and not a picture of it. */
const solid = { mariadb: "mariadb", debezium: "debezium", kafka: "kafka", spark: "spark", airflow: "airflow", hive: "hive-mark" };

/** The canvas, the level strip along the bottom, and the wiring between buttons and the game. */
export default function Game({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");
  const [place, setPlace] = useState(0);
  const [tone, setTone] = useState<"milk" | "ink">("milk");

  useEffect(() => {
    let gone = false;
    const holder = root.current!;
    const broken = holder.querySelector<HTMLElement>("[data-broken]");
    (async () => {
      try {
        const css = getComputedStyle(document.documentElement);
        const [{ Game: Engine }, images, svgs] = await Promise.all([
          import("@/lib/game/engine"),
          Promise.all(logos.map(async ({ name, file }) => {
            const image = new Image();
            image.src = `/logos/${file}`;
            await image.decode().catch(() => {});
            return { name, image };
          })),
          Promise.all(Object.entries(solid).map(async ([name, file]) => [name, await (await fetch(`/logos/${file}.svg`)).text()])).then(Object.fromEntries),
          document.fonts.ready,
          // Canvas text needs its fonts up front. Rejects where a local fallback is missing, which is fine.
          document.fonts.load(`800 40px ${css.getPropertyValue("--font-sans")}`, "₹140 chai").catch(() => []),
          document.fonts.load(`500 40px ${css.getPropertyValue("--font-mono")}`, "₹20 tmp_final_v2").catch(() => []),
        ]);
        if (gone || !canvas.current) return;
        engine.current = new Engine(canvas.current, holder, images, svgs, {
          place: setPlace,
          tone: setTone,
          broken: (total) => { if (broken) broken.textContent = `${total} broken, 0 phone calls.`; },
        });
        Object.assign(window, { game: engine.current });
        setState("ready");
      } catch (error) {
        console.warn("The story runs without 3D:", error);
        if (!gone) setState("flat");
      }
    })();
    return () => {
      gone = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  const travel = useCallback((to: number) => {
    const section = root.current!.querySelector<HTMLElement>('[data-set="story"]')!;
    const long = section.offsetHeight - (section.firstElementChild as HTMLElement).offsetHeight;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: section.getBoundingClientRect().top + scrollY + long * to, behavior: calm ? "auto" : "smooth" });
  }, []);

  const press = useCallback((event: React.MouseEvent) => {
    const name = (event.target as Element).closest<HTMLElement>("[data-act]")?.dataset.act;
    if (!name) return;
    engine.current?.act(name);
    if (name === "start") travel(strip[1].at);
    if (name === "guess") travel(pointIn("nomap", 0.95));
  }, [travel]);

  return (
    <div ref={root} className={styles.game} data-state={state} data-tone={tone} onClick={press}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {children}
      <nav className={styles.track} aria-label="Levels" data-solid="">
        <ol>
          {strip.map(({ label, at }, i) => (
            <li key={label} data-seen={i <= place}>
              <button type="button" aria-current={i === place ? "step" : undefined} onClick={() => travel(at)}>{label}</button>
            </li>
          ))}
        </ol>
        <i className={styles.dot} />
      </nav>
    </div>
  );
}
