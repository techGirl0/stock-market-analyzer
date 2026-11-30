import styles from "./NoticeBar.module.css";

interface NoticeBarProps {
  children: React.ReactNode;
}

export function NoticeBar({ children }: NoticeBarProps) {
  return (
    <div className={styles.root} role="note">
      <span className={styles.icon} aria-hidden="true">ⓘ</span>
      <span className={styles.text}>{children}</span>
    </div>
  );
}
