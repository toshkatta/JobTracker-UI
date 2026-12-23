import styles from './LabelledText.module.css';

type LabelledTextProps = {
  label: string;
  text: string;
};

// A small muted label over text shown in full, wrapping when it is long.
export function LabelledText({ label, text }: LabelledTextProps) {
  return (
    <div>
      <p className={styles.label}>{label}</p>
      <p className={styles.text}>{text}</p>
    </div>
  );
}
