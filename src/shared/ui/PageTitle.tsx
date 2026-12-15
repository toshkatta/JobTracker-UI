import styles from './PageTitle.module.css';

type PageTitleProps = {
  title: string;
  // A line under the title, such as how many items the page holds.
  note?: string;
};

export function PageTitle({ title, note }: PageTitleProps) {
  return (
    <div className={styles.pageTitle}>
      <h1>{title}</h1>
      {note !== undefined && <p className={styles.note}>{note}</p>}
    </div>
  );
}
