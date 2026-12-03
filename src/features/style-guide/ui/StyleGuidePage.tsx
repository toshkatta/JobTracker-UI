import { ButtonSection } from './ButtonSection.tsx';
import { SpinnerSection } from './SpinnerSection.tsx';
import styles from './StyleGuidePage.module.css';
import { ThemeSection } from './ThemeSection.tsx';

// The token names this page shows, in the order of the token stylesheet.
const COLOR_TOKENS = [
  '--color-bg',
  '--color-surface',
  '--color-surface-alt',
  '--color-border',
  '--color-text',
  '--color-text-muted',
  '--color-accent',
  '--color-accent-hover',
  '--color-on-accent',
  '--color-accent-text',
  '--color-accent-soft',
  '--color-focus-ring',
  '--color-danger',
  '--color-danger-hover',
  '--color-on-danger',
  '--color-backdrop',
] as const;

const TONES = ['blue', 'violet', 'orange', 'olive', 'red', 'neutral'] as const;

const TYPE_STEPS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const;

const SPACE_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16] as const;

const RADIUS_TOKENS = [
  '--radius-md',
  '--radius-lg',
  '--radius-xl',
  '--radius-full',
] as const;

const SHADOW_TOKENS = ['--shadow-popup', '--shadow-modal'] as const;

export function StyleGuidePage() {
  return (
    <main className={styles.page}>
      <h1>Style guide</h1>
      <p className={styles.intro}>
        Every token in the current theme. Body text links look{' '}
        <a href="#colours">like this</a>.
      </p>
      <ThemeSection />
      <ColourSection />
      <ToneSection />
      <TypeSection />
      <SpacingSection />
      <RadiusSection />
      <ShadowSection />
      <ButtonSection />
      <SpinnerSection />
    </main>
  );
}

function ColourSection() {
  return (
    <section className={styles.section} aria-labelledby="colours">
      <h2 id="colours">Colours</h2>
      <ul className={styles.grid}>
        {COLOR_TOKENS.map((token) => (
          <li key={token} className={styles.swatch}>
            <span
              className={styles.swatchColour}
              style={{ backgroundColor: `var(${token})` }}
            />
            <code className={styles.label}>{token}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ToneSection() {
  return (
    <section className={styles.section} aria-labelledby="tones">
      <h2 id="tones">Badge tones</h2>
      <ul className={styles.row}>
        {TONES.map((tone) => (
          <li
            key={tone}
            className={styles.tone}
            style={{
              backgroundColor: `var(--color-tone-${tone}-bg)`,
              color: `var(--color-tone-${tone}-text)`,
              borderColor: `var(--color-tone-${tone}-border)`,
            }}
          >
            {tone}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TypeSection() {
  return (
    <section className={styles.section} aria-labelledby="type">
      <h2 id="type">Type scale</h2>
      <ul className={styles.stack}>
        {TYPE_STEPS.map((step) => (
          <li key={step}>
            <code className={styles.label}>--font-size-{step}</code>
            <p
              style={{
                fontSize: `var(--font-size-${step})`,
                lineHeight: `var(--line-height-${step})`,
              }}
            >
              Applied for Backend Engineer on <time>2026-12-03 14:30</time>
            </p>
          </li>
        ))}
      </ul>
      <ul className={styles.row}>
        <li style={{ fontWeight: 'var(--font-weight-regular)' }}>
          Regular 400
        </li>
        <li style={{ fontWeight: 'var(--font-weight-medium)' }}>Medium 500</li>
        <li style={{ fontWeight: 'var(--font-weight-semibold)' }}>
          Semibold 600
        </li>
      </ul>
    </section>
  );
}

function SpacingSection() {
  return (
    <section className={styles.section} aria-labelledby="spacing">
      <h2 id="spacing">Spacing</h2>
      <ul className={styles.stack}>
        {SPACE_STEPS.map((step) => (
          <li key={step} className={styles.spaceStep}>
            <code className={styles.label}>--space-{step}</code>
            <span
              className={styles.spaceBar}
              style={{ inlineSize: `var(--space-${step})` }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function RadiusSection() {
  return (
    <section className={styles.section} aria-labelledby="radii">
      <h2 id="radii">Radii</h2>
      <ul className={styles.row}>
        {RADIUS_TOKENS.map((token) => (
          <li key={token} className={styles.swatch}>
            <span
              className={styles.shapeBox}
              style={{ borderRadius: `var(${token})` }}
            />
            <code className={styles.label}>{token}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ShadowSection() {
  return (
    <section className={styles.section} aria-labelledby="shadows">
      <h2 id="shadows">Shadows</h2>
      <ul className={styles.row}>
        {SHADOW_TOKENS.map((token) => (
          <li key={token} className={styles.swatch}>
            <span
              className={styles.floatingBox}
              style={{ boxShadow: `var(${token})` }}
            />
            <code className={styles.label}>{token}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
