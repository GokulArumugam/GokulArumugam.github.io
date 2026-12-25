"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Steps through scripted scenes while the element is on screen. `scenes` holds the length of every step in
 * milliseconds and must be a stable reference. Scenes loop until the reader picks one, which then plays once.
 * With reduced motion (and before the first play) a scene sits on its last step.
 */
export function useScene<T extends HTMLElement>(scenes: number[][]) {
  const ref = useRef<T>(null);
  const started = useRef(false);
  const [visible, setVisible] = useState(false);
  const [held, setHeld] = useState(false);
  const [{ scene, step }, setPosition] = useState({ scene: 0, step: scenes[0].length - 1 });

  useEffect(() => {
    if (!ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const views = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        setPosition({ scene: 0, step: 0 });
      }
    }, { threshold: 0.3 });
    views.observe(ref.current);
    return () => views.disconnect();
  }, []);

  useEffect(() => {
    const last = step === scenes[scene].length - 1;
    if (!visible || (last && held)) return;
    const timer = setTimeout(
      () => setPosition(last ? { scene: (scene + 1) % scenes.length, step: 0 } : { scene, step: step + 1 }),
      scenes[scene][step],
    );
    return () => clearTimeout(timer);
  }, [scenes, scene, step, visible, held]);

  const select = useCallback((next: number) => {
    started.current = true;
    setHeld(true);
    setVisible(true); // A tap plays even when most of the panel is still below the fold.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPosition({ scene: next, step: still ? scenes[next].length - 1 : 0 });
  }, [scenes]);

  return { ref, scene, step, select };
}
