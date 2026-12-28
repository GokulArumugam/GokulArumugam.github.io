import styles from "@/app/home.module.css";
import { groups } from "@/lib/tools";

export default function Toolbox() {
  return (
    <dl className={styles.tools}>
      {groups.map(({ label, tools }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {tools.map(([name, logo]) => (
              <span key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logo && <i><img src={`/logos/${logo}`} alt="" width="20" height="20" loading="lazy" /></i>}
                {name}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
