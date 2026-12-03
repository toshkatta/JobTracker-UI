import { Button } from '@/shared/ui/Button.tsx';
import { Plus, Save, Trash2, X } from '@/shared/ui/icons.ts';

import styles from './ButtonSection.module.css';
import { LoadingButtonDemo } from './LoadingButtonDemo.tsx';
import pageStyles from './StyleGuidePage.module.css';

const VARIANTS = [
  { variant: 'primary', name: 'Primary' },
  { variant: 'secondary', name: 'Secondary' },
  { variant: 'danger', name: 'Danger' },
  { variant: 'ghost', name: 'Ghost' },
] as const;

const STATES = ['Normal', 'Hover', 'Focus', 'Disabled', 'Loading'] as const;

// The button styles show these states on request, without a pointer or keyboard.
const PREVIEWS: Partial<Record<(typeof STATES)[number], string>> = {
  Hover: 'hover',
  Focus: 'focus',
};

export function ButtonSection() {
  return (
    <section className={pageStyles.section} aria-labelledby="buttons">
      <h2 id="buttons">Buttons</h2>
      <div className={styles.scroller}>
        <table className={styles.matrix}>
          <thead>
            <tr>
              <th scope="col">Variant</th>
              {STATES.map((state) => (
                <th key={state} scope="col">
                  {state}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VARIANTS.map(({ variant, name }) => (
              <tr key={variant}>
                <th scope="row">{name}</th>
                {STATES.map((state) => (
                  <td key={state}>
                    <Button
                      variant={variant}
                      disabled={state === 'Disabled'}
                      loading={state === 'Loading'}
                      data-preview={PREVIEWS[state]}
                    >
                      {name}
                    </Button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={pageStyles.row}>
        <Button variant="primary" icon={Plus}>
          Add job application
        </Button>
        <Button variant="danger" icon={Trash2}>
          Delete
        </Button>
        <Button variant="danger" icon={Trash2} loading>
          Delete
        </Button>
      </div>
      <section className={pageStyles.section} aria-labelledby="icon-only">
        <h3 id="icon-only">Icon-only buttons</h3>
        <div className={pageStyles.row}>
          <Button variant="primary" icon={Plus} label="Add" />
          <Button variant="secondary" icon={Save} label="Save" />
          <Button variant="danger" icon={Trash2} label="Delete" />
          <Button variant="ghost" icon={X} label="Close" />
          <Button variant="ghost" icon={X} label="Dismiss" disabled />
          <Button variant="secondary" icon={Save} label="Saving" loading />
        </div>
      </section>
      <LoadingButtonDemo />
    </section>
  );
}
