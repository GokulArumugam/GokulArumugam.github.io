"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lost as Warehouse } from "@/lib/lost/engine";
import { logos } from "@/lib/tools";
import styles from "./Lost.module.css";

const aisles = ["Start", "The job", "Deliveries", "Labels", "Jobs", "The map", "Found it"];
const spots = [0, 0.122, 0.278, 0.44, 0.632, 0.82, 1];

/** The canvas, the aisle map along the bottom, and the wiring between buttons and the robot. */
export default function Lost({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Warehouse | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");
  const [place, setPlace] = useState(0);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    let gone = false;
    const holder = root.current!;
    const fallen = holder.querySelector<HTMLElement>("[data-fallen]");
    (async () => {
      try {
        const css = getComputedStyle(document.documentElement);
        const [{ Lost: Engine }, images] = await Promise.all([
          import("@/lib/lost/engine"),
          Promise.all(logos.map(async ({ name, file }) => {
            const image = new Image();
            image.src = `/logos/${file}`;
            await image.decode().catch(() => {});
            return { name, image };
          })),
          document.fonts.ready,
          // Canvas text needs its fonts up front. Rejects where a local fallback is missing, which is fine.
          document.fonts.load(`800 40px ${css.getPropertyValue("--font-sans")}`, "₹140 chai").catch(() => []),
          document.fonts.load(`500 40px ${css.getPropertyValue("--font-mono")}`, "tmp_final_v2").catch(() => []),
        ]);
        if (gone || !canvas.current) return;
        engine.current = new Engine(canvas.current, holder, images, {
          place: setPlace,
          lit: setLit,
          fallen: (total) => { if (fallen) fallen.textContent = `${total} fallen, 0 phone calls.`; },
        });
        Object.assign(window, { lost: engine.current });
        setState("ready");
      } catch (error) {
        console.warn("Story runs without 3D:", error);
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
    if (name === "send") travel(spots[1]);
  }, [travel]);

  return (
    <div ref={root} className={styles.lost} data-state={state} data-lit={lit} onClick={press}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {children}
      <nav className={styles.track} aria-label="Places in the warehouse" data-solid="">
        <ol>
          {aisles.map((name, i) => (
            <li key={name} data-seen={i <= place}>
              <button type="button" aria-current={i === place ? "step" : undefined} onClick={() => travel(spots[i])}>{name}</button>
            </li>
          ))}
        </ol>
        <i className={styles.dot} />
      </nav>
    </div>
  );
}
