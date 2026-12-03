import type { ReactNode } from 'react';

import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { Mail } from '@/shared/ui/icons.ts';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Textarea } from '@/shared/ui/Textarea.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

import styles from './FieldSection.module.css';
import pageStyles from './StyleGuidePage.module.css';

export function FieldSection() {
  return (
    <section className={pageStyles.section} aria-labelledby="fields">
      <h2 id="fields">Form fields</h2>
      <FieldStates id="text-field" title="Text field">
        <State name="Empty">
          <TextField label="Email" icon={Mail} placeholder="you@example.com" />
        </State>
        <State name="Filled">
          <TextField label="Email" icon={Mail} defaultValue="ada@example.com" />
        </State>
        <State name="Focused">
          <TextField
            label="Email"
            icon={Mail}
            defaultValue="ada@example.com"
            data-preview="focus"
          />
        </State>
        <State name="With hint">
          <TextField
            label="Email"
            icon={Mail}
            hint="We only use it to sign you in."
          />
        </State>
        <State name="Invalid">
          <TextField
            label="Email"
            icon={Mail}
            defaultValue="ada@"
            error="Enter a valid email address."
          />
        </State>
        <State name="Disabled">
          <TextField
            label="Email"
            icon={Mail}
            defaultValue="ada@example.com"
            disabled
          />
        </State>
      </FieldStates>
      <FieldStates id="password-field" title="Password field">
        <State name="Empty">
          <PasswordField label="Password" />
        </State>
        <State name="Filled">
          <PasswordField label="Password" defaultValue="correct horse" />
        </State>
        <State name="Focused">
          <PasswordField
            label="Password"
            defaultValue="correct horse"
            data-preview="focus"
          />
        </State>
        <State name="With hint">
          <PasswordField label="Password" hint="At least 8 characters." />
        </State>
        <State name="Invalid">
          <PasswordField
            label="Password"
            defaultValue="short"
            error="Use at least 8 characters."
          />
        </State>
        <State name="Disabled">
          <PasswordField
            label="Password"
            defaultValue="correct horse"
            disabled
          />
        </State>
      </FieldStates>
      <FieldStates id="textarea" title="Textarea">
        <State name="Empty">
          <Textarea label="Description" placeholder="What the role involves" />
        </State>
        <State name="Filled">
          <Textarea label="Description" defaultValue={DESCRIPTION} />
        </State>
        <State name="Focused">
          <Textarea
            label="Description"
            defaultValue={DESCRIPTION}
            data-preview="focus"
          />
        </State>
        <State name="With hint">
          <Textarea label="Description" hint="Up to 2000 characters." />
        </State>
        <State name="Invalid">
          <Textarea
            label="Description"
            defaultValue=" "
            error="Enter a description."
          />
        </State>
        <State name="Disabled">
          <Textarea label="Description" defaultValue={DESCRIPTION} disabled />
        </State>
      </FieldStates>
      <FieldStates id="select" title="Select">
        <State name="Empty">
          <Select label="Status" defaultValue="">
            <option value="" disabled>
              Choose a status
            </option>
            <StatusOptions />
          </Select>
        </State>
        <State name="Filled">
          <Select label="Status" defaultValue="INTERVIEW">
            <StatusOptions />
          </Select>
        </State>
        <State name="Focused">
          <Select label="Status" defaultValue="INTERVIEW" data-preview="focus">
            <StatusOptions />
          </Select>
        </State>
        <State name="With hint">
          <Select
            label="Status"
            defaultValue="APPLIED"
            hint="Where the job application stands."
          >
            <StatusOptions />
          </Select>
        </State>
        <State name="Invalid">
          <Select label="Status" defaultValue="" error="Choose a status.">
            <option value="" disabled>
              Choose a status
            </option>
            <StatusOptions />
          </Select>
        </State>
        <State name="Disabled">
          <Select label="Status" defaultValue="INTERVIEW" disabled>
            <StatusOptions />
          </Select>
        </State>
      </FieldStates>
      <FieldStates id="checkbox" title="Checkbox">
        <State name="Empty">
          <Checkbox label="Important" />
        </State>
        <State name="Filled">
          <Checkbox label="Important" defaultChecked />
        </State>
        <State name="Focused">
          <Checkbox label="Important" defaultChecked data-preview="focus" />
        </State>
        <State name="Disabled">
          <Checkbox label="Important" disabled />
        </State>
      </FieldStates>
    </section>
  );
}

// Sample content; the real options come from the job-applications domain.
const DESCRIPTION =
  'Build and run the payments API. Second interview with the platform team.';

const STATUSES = [
  { value: 'APPLIED', name: 'Applied' },
  { value: 'INTERVIEW', name: 'Interview' },
  { value: 'OFFER', name: 'Offer' },
  { value: 'ACCEPTED', name: 'Accepted' },
  { value: 'REJECTED', name: 'Rejected' },
  { value: 'WITHDRAWN', name: 'Withdrawn' },
] as const;

function StatusOptions() {
  return STATUSES.map(({ value, name }) => (
    <option key={value} value={value}>
      {name}
    </option>
  ));
}

function FieldStates({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={pageStyles.section} aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      <div className={styles.states}>{children}</div>
    </section>
  );
}

function State({ name, children }: { name: string; children: ReactNode }) {
  return (
    <fieldset className={styles.state}>
      <legend className={pageStyles.label}>{name}</legend>
      {children}
    </fieldset>
  );
}
