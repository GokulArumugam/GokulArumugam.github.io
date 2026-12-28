import styles from "./Story.module.css";

const lines: [floor: number, text: string, value: string][] = [
  [0, "1 x cutting chai", "₹20"],
  [1, "status", "paid"],
  [2, "picked up by", "Debezium"],
  [3, "restarted", "once"],
  [4, "landed in", "Hive"],
  [4, "last seen", "no idea"],
  [5, "found by", "an agent"],
];
const headings = ["Not paid yet", "Became a row", "In the pipe", "Among the jobs", "Lost", "Found"];

/** What happened to the ₹20, printed as it happens. */
export default function Receipt({ reached, here, paid }: { reached: number; here: string; paid: boolean }) {
  const shown = lines.filter(([floor]) => floor <= reached || (floor === 1 && paid));
  const story = !["tools", "end"].includes(here);
  const status = reached === 0 && paid ? "Paid" : headings[Math.min(reached, headings.length - 1)];
  return (
    <aside className={styles.receipt} data-hidden={!story} aria-label="What happened to the ₹20">
      <div className={styles.slot} />
      <div className={styles.paper} key={shown.length}>
        <p className={styles.shop}>Tuesday, 4:52 PM</p>
        <dl>
          {shown.map(([floor, text, value], i) => (
            <div key={`${floor}-${text}`} data-new={i === shown.length - 1}><dt>{text}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <p className={styles.status} data-status={status}>{status}</p>
      </div>
    </aside>
  );
}
