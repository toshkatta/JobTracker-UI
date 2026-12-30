import { AmountSection } from './AmountSection.tsx';
import { BadgeSection } from './BadgeSection.tsx';
import { ButtonSection } from './ButtonSection.tsx';
import { CardSection } from './CardSection.tsx';
import { DrawerSection } from './DrawerSection.tsx';
import { EllipsisTextSection } from './EllipsisTextSection.tsx';
import { FieldSection } from './FieldSection.tsx';
import { LinkSection } from './LinkSection.tsx';
import { ListControlSection } from './ListControlSection.tsx';
import { ModalSection } from './ModalSection.tsx';
import { SkeletonSection } from './SkeletonSection.tsx';
import { SpinnerSection } from './SpinnerSection.tsx';
import { StateSection } from './StateSection.tsx';
import { ThemeSection } from './ThemeSection.tsx';
import { ToastSection } from './ToastSection.tsx';
import { ToneIconSection } from './ToneIconSection.tsx';

import styles from './StyleGuidePage.module.css';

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
  '--color-accent-soft-highlight',
  '--color-focus-ring',
  '--color-danger',
  '--color-danger-hover',
  '--color-on-danger',
  '--color-backdrop',
  '--color-tooltip-bg',
  '--color-tooltip-text',
] as const;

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
        Every token and building block in the current theme. Hover over or Tab
        to the buttons, fields and links to see their hover and focus states.
      </p>
      <ThemeSection />
      <ColourSection />
      <BadgeSection />
      <ToneIconSection />
      <TypeSection />
      <LinkSection />
      <SpacingSection />
      <RadiusSection />
      <ShadowSection />
      <ButtonSection />
      <SpinnerSection />
      <FieldSection />
      <CardSection />
      <ListControlSection />
      <SkeletonSection />
      <AmountSection />
      <EllipsisTextSection />
      <StateSection />
      <ToastSection />
      <ModalSection />
      <DrawerSection />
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
