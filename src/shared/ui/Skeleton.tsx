import styles from './Skeleton.module.css';

type SkeletonProps = {
  // The kind of content it stands in for, which sets its size.
  shape: 'heading' | 'text' | 'badge' | 'block';
};

// Hidden from screen readers: its container announces loading (aria-busy).
export function Skeleton({ shape }: SkeletonProps) {
  return <span aria-hidden className={`${styles.skeleton} ${styles[shape]}`} />;
}
