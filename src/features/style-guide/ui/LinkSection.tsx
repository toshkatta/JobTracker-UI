import { ArrowLeft } from '@/shared/ui/icons.ts';
import { StandaloneLink } from '@/shared/ui/StandaloneLink.tsx';

import styles from './StyleGuidePage.module.css';

export function LinkSection() {
  return (
    <section className={styles.section} aria-labelledby="links">
      <h2 id="links">Links</h2>
      <p>
        A link in running text is <a href="#links">always underlined</a>.
      </p>
      <div className={styles.row}>
        <StandaloneLink to="/style-guide" hash="links" icon={ArrowLeft}>
          Back to the list
        </StandaloneLink>
      </div>
    </section>
  );
}
