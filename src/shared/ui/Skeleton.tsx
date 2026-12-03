import styles from './Skeleton.module.css';

type SkeletonProps = {
  // The kind of content it stands in for, which sets its size.
  shape: 'heading' | 'text' | 'badge' | 'block';
};

// A first-load placeholder. Hidden from screen readers: the loading state is
// announced by its container (aria-busy), not by each placeholder.
export function Skeleton({ shape }: SkeletonProps) {
  return <span aria-hidden className={`${styles.skeleton} ${styles[shape]}`} />;
}
