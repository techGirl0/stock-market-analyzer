import { formatDateTime } from "@/lib/format";
import styles from "./ai.module.css";

/** Timestamp, model version, assumptions and the uncertainty note shown on every risk/forecast view. */
export function PanelFooter({
  calculatedAt,
  version,
  assumptions,
}: {
  calculatedAt: string;
  version: string;
  assumptions: string[];
}) {
  return (
    <div className={styles.panelFooter}>
      <p>
        Calculated {formatDateTime(calculatedAt)} · model {version}
      </p>
      {assumptions.length > 0 && (
        <details className={styles.assumptions}>
          <summary>Assumptions ({assumptions.length})</summary>
          <ul>
            {assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </details>
      )}
      <p className={styles.uncertainty}>Results are uncertain and not investment advice.</p>
    </div>
  );
}
