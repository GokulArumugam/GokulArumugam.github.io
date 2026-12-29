/** The journey as plain numbers, shared by the page and the engine. Lengths are in screens of scrolling. */
const plan = [
  { name: "start", hold: 0.35, move: 1 },
  { name: "mariadb", hold: 1.3, move: 1 },
  { name: "kafka", hold: 1.6, move: 1 },
  { name: "spark", hold: 1.5, move: 1 },
  { name: "airflow", hold: 1.9, move: 1 },
  { name: "nomap", hold: 1.9, move: 1 },
  { name: "warehouse", hold: 4.2, move: 0 },
] as const;

export type LevelName = (typeof plan)[number]["name"];
const total = plan.reduce((sum, { hold, move }) => sum + hold + move, 0);

/** How many screens tall the section has to be. */
export const LENGTH = Math.round(total + 1);

let at = 0;
/** Where each level holds still, as scroll progress from 0 to 1. */
export const levels = plan.map(({ name, hold, move }, index) => {
  const from = at / total;
  const to = (at + hold) / total;
  at += hold + move;
  return { name, index, from, to };
});

export const spanOf = (name: LevelName) => levels.find((level) => level.name === name)!;
/** Progress for a point inside a level's hold. */
export const pointIn = (name: LevelName, k: number) => {
  const { from, to } = spanOf(name);
  return from + (to - from) * k;
};

/** The warehouse has three parts: the map appears, the robot follows it, the answer. */
export const FOLLOW = 0.4;
export const FOUND = 0.8;

/** Stops for the strip along the bottom: where a press takes you, and from where it counts as being there. */
export const strip: { label: string; at: number; from: number }[] = [
  { label: "Start", at: 0, from: 0 },
  { label: "MariaDB", at: pointIn("mariadb", 0.4), from: spanOf("mariadb").from - 0.02 },
  { label: "Kafka", at: pointIn("kafka", 0.4), from: spanOf("kafka").from - 0.02 },
  { label: "Spark", at: pointIn("spark", 0.4), from: spanOf("spark").from - 0.02 },
  { label: "Airflow", at: pointIn("airflow", 0.35), from: spanOf("airflow").from - 0.02 },
  { label: "No map", at: pointIn("nomap", 0.25), from: spanOf("nomap").from - 0.02 },
  { label: "Warehouse", at: pointIn("warehouse", 0.32), from: spanOf("warehouse").from - 0.02 },
  { label: "Found it", at: 1, from: pointIn("warehouse", FOUND) },
];
