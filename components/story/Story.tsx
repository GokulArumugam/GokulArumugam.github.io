"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/story/engine";
import { logos } from "@/lib/tools";
import Receipt from "./Receipt";
import styles from "./Story.module.css";

const order = ["street", "everyone", "pipeline", "jobs", "warehouse", "map", "tools", "end"];

/** Holds the canvas and the receipt, and passes button presses in the page on to the toys. */
export default function Story({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");
  const [reached, setReached] = useState(0);
  const [here, setHere] = useState("street");
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    let gone = false;
    const holder = root.current!;
    const fallen = holder.querySelector<HTMLElement>("[data-fallen]");
    (async () => {
      try {
        const [{ Engine }, images] = await Promise.all([
          import("@/lib/story/engine"),
          Promise.all(logos.map(async ({ name, file }) => {
            const image = new Image();
            image.src = `/logos/${file}`;
            await image.decode().catch(() => {});
            return { name, image };
          })),
          document.fonts.ready,
          // Canvas text needs its fonts up front. Rejects where a local fallback is missing, which is fine.
          document.fonts.load(`800 40px ${getComputedStyle(document.documentElement).getPropertyValue("--font-sans")}`, "₹20 chai").catch(() => []),
          document.fonts.load(`500 40px ${getComputedStyle(document.documentElement).getPropertyValue("--font-mono")}`, "tmp_final_v2").catch(() => []),
        ]);
        if (gone || !canvas.current) return;
        engine.current = new Engine(canvas.current, holder, images, {
          floor: (key) => {
            setHere(key);
            setReached((most) => Math.max(most, order.indexOf(key)));
          },
          fallen: (total) => { if (fallen) fallen.textContent = `${total} knocked over, 0 phone calls.`; },
        });
        Object.assign(window, { story: engine.current });
        setState("ready");
      } catch (error) {
        // No WebGL: the colours and the words still tell it.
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

  const press = useCallback((event: React.MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>("[data-act]");
    if (!button) return;
    const name = button.dataset.act!;
    engine.current?.act(button.closest<HTMLElement>("[data-floor]")!.dataset.floor!, name);
    if (name !== "pay") return;
    setPaid(true);
    const next = root.current!.querySelector<HTMLElement>('[data-floor="everyone"]')!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => window.scrollTo({ top: next.getBoundingClientRect().top + scrollY + innerHeight * 0.12, behavior: calm ? "auto" : "smooth" }), calm ? 0 : 750);
  }, []);

  return (
    <div ref={root} className={styles.story} data-state={state} onClick={press}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {children}
      <Receipt reached={reached} here={here} paid={paid || reached > 0} />
    </div>
  );
}
