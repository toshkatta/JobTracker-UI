import styles from './Skeleton.module.css';

type SkeletonProps = {
  // The kind of content it stands in for, which sets its size; `fill` takes the
  // size of the grid area it is in.
  shape: 'heading' | 'text' | 'badge' | 'block' | 'fill';
};

// Hidden from screen readers: its container announces loading (aria-busy).
export function Skeleton({ shape }: SkeletonProps) {
  return <span aria-hidden className={`${styles.skeleton} ${styles[shape]}`} />;
}
