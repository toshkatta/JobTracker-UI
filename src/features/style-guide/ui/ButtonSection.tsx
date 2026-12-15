import { Button } from '@/shared/ui/Button.tsx';
import { Eye, Lock, Mail, Plus, Trash2 } from '@/shared/ui/icons.ts';

import { LoadingButtonDemo } from './LoadingButtonDemo.tsx';

import styles from './ButtonSection.module.css';
import pageStyles from './StyleGuidePage.module.css';

const VARIANTS = [
  { variant: 'primary', name: 'Primary' },
  { variant: 'secondary', name: 'Secondary' },
  { variant: 'danger', name: 'Danger' },
  { variant: 'ghost', name: 'Ghost' },
] as const;

// Hover and focus show live, under the pointer and with Tab.
const STATES = ['Normal', 'Disabled', 'Loading'] as const;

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
                      isLoading={state === 'Loading'}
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
        <Button variant="danger" icon={Trash2} isLoading>
          Delete
        </Button>
      </div>
      <section className={pageStyles.section} aria-labelledby="icon-only">
        <h3 id="icon-only">Icon-only buttons</h3>
        <div className={pageStyles.row}>
          <Button variant="primary" icon={Plus} label="Add" />
          <Button variant="secondary" icon={Eye} label="Show" />
          <Button variant="danger" icon={Trash2} label="Delete" />
          <Button variant="ghost" icon={Mail} label="Email" />
          <Button variant="ghost" icon={Lock} label="Lock" disabled />
          <Button variant="secondary" icon={Eye} label="Showing" isLoading />
        </div>
      </section>
      <LoadingButtonDemo />
    </section>
  );
}
