import { useState, type ComponentProps, type ReactNode } from 'react';

import type { EnteredDateTimeRange } from '@/shared/time/dateTimeRange.ts';
import type { EnteredDateTime } from '@/shared/time/enteredDateTime.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { DateTimeField } from '@/shared/ui/DateTimeField.tsx';
import { DateTimeRangeField } from '@/shared/ui/DateTimeRangeField.tsx';
import { FormFooter } from '@/shared/ui/FormFooter.tsx';
import { Euro, Info, Mail } from '@/shared/ui/icons.ts';
import { MultiSelect } from '@/shared/ui/MultiSelect.tsx';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { RangeFieldset } from '@/shared/ui/RangeFieldset.tsx';
import { RemainingCharacters } from '@/shared/ui/RemainingCharacters.tsx';
import { Select, type SelectOption } from '@/shared/ui/Select.tsx';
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
        <State name="Invalid, with a link">
          <TextField
            label="Email"
            icon={Mail}
            defaultValue="ada@example.com"
            error={
              <>
                An account with this email already exists.{' '}
                <a href="#fields">Log in instead</a>.
              </>
            }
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
        <State name="With hint">
          <Textarea label="Description" hint="Up to 2000 characters." />
        </State>
        <State name="With the save shortcut">
          <Textarea label="Description" hasSaveHint />
        </State>
        <State name="Invalid">
          <Textarea
            label="Description"
            defaultValue=" "
            error="Enter a description."
          />
        </State>
        <State name="Near the limit">
          <LimitedTextareaDemo initialText={DESCRIPTION} />
        </State>
        <State name="Over the limit">
          <LimitedTextareaDemo initialText={`${DESCRIPTION} And more.`} />
        </State>
        <State name="Disabled">
          <Textarea label="Description" defaultValue={DESCRIPTION} disabled />
        </State>
      </FieldStates>
      <FieldStates id="date-time-field" title="Date-time field">
        <State name="Empty">
          <DateTimeDemo label="Applied On" />
        </State>
        <State name="Filled">
          <DateTimeDemo label="Applied On" initialValue={APPLIED_ON} />
        </State>
        <State name="With hint">
          <DateTimeDemo
            label="Applied On"
            initialValue={APPLIED_ON}
            hint="Pick it or type it."
          />
        </State>
        <State name="Invalid">
          <DateTimeDemo
            label="Applied On"
            initialValue={APPLIED_ON}
            error="Can't be later than now."
          />
        </State>
        <State name="Disabled">
          <DateTimeDemo label="Applied On" initialValue={APPLIED_ON} disabled />
        </State>
        <State name="Unreadable">
          <DateTimeDemo label="Applied On" initialValue="yesterday" />
        </State>
      </FieldStates>
      <FieldStates id="date-time-range-field" title="Date-time range field">
        <State name="Empty">
          <DateTimeRangeDemo />
        </State>
        <State name="Both ends">
          <DateTimeRangeDemo
            initialValue={{ from: APPLIED_ON, to: APPLIED_BY }}
          />
        </State>
        <State name="Only one end">
          <DateTimeRangeDemo initialValue={{ from: APPLIED_ON }} />
        </State>
        <State name="Preset on">
          <DateTimeRangeDemo initialValue={{ preset: 'last-7-days' }} />
        </State>
        <State name="Invalid">
          <DateTimeRangeDemo
            initialValue={{ from: APPLIED_BY, to: APPLIED_ON }}
          />
        </State>
        <State name="Disabled">
          <DateTimeRangeDemo
            initialValue={{ from: APPLIED_ON, to: APPLIED_BY }}
            hint="Pick a preset, or one or both dates."
            disabled
          />
        </State>
      </FieldStates>
      <FieldStates id="select" title="Select">
        <State name="Empty">
          <SelectDemo
            label="Size"
            options={SIZES}
            placeholder="Choose a size"
          />
        </State>
        <State name="Filled">
          <SelectDemo label="Size" options={SIZES} initialValue="medium" />
        </State>
        <State name="With badges">
          <SelectDemo label="Plan" options={PLANS} initialValue="pro" />
        </State>
        <State name="Long list">
          <SelectDemo
            label="Start time"
            options={START_TIMES}
            initialValue="09:00"
          />
        </State>
        <State name="With hint">
          <SelectDemo
            label="Size"
            options={SIZES}
            initialValue="small"
            hint="Pick the closest fit."
          />
        </State>
        <State name="Invalid">
          <SelectDemo
            label="Size"
            options={SIZES}
            placeholder="Choose a size"
            error="Choose a size."
          />
        </State>
        <State name="Disabled">
          <SelectDemo
            label="Size"
            options={SIZES}
            initialValue="medium"
            disabled
          />
        </State>
      </FieldStates>
      <FieldStates id="range-fieldset" title="Range fieldset">
        <State name="With hint">
          <NumberRangeDemo hint="Either end can stay empty." />
        </State>
        <State name="Invalid">
          <NumberRangeDemo minimum="90" error="Must be at least the minimum." />
        </State>
        <State name="Disabled">
          <NumberRangeDemo hint="Either end can stay empty." disabled />
        </State>
      </FieldStates>
      <FieldStates id="multi-select" title="Multi-select">
        <State name="None chosen">
          <MultiSelectDemo label="Size" options={SIZES} />
        </State>
        <State name="One chosen">
          <MultiSelectDemo
            label="Size"
            options={SIZES}
            initialValue={['medium']}
          />
        </State>
        <State name="Several chosen">
          <MultiSelectDemo
            label="Size"
            options={SIZES}
            initialValue={['small', 'large']}
          />
        </State>
        <State name="With badges">
          <MultiSelectDemo
            label="Plan"
            options={PLANS}
            initialValue={['pro']}
          />
        </State>
      </FieldStates>
      <FieldStates id="checkbox" title="Checkbox">
        <State name="Empty">
          <Checkbox label="Important" />
        </State>
        <State name="Filled">
          <Checkbox label="Important" defaultChecked />
        </State>
        <State name="Disabled">
          <Checkbox label="Important" disabled />
        </State>
      </FieldStates>
      <FieldStates id="form-footer" title="Form footer">
        <State name="Option and submit">
          <FormFooter>
            <Checkbox label="Pinned" />
            <Button variant="primary">Submit</Button>
          </FormFooter>
        </State>
      </FieldStates>
    </section>
  );
}

const DESCRIPTION =
  'Build and run the payments API. Second interview with the platform team.';

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'medium', text: 'Medium' },
  { value: 'large', text: 'Large' },
] as const satisfies readonly SelectOption<string>[];

const PLANS = [
  { value: 'free', text: 'Free' },
  {
    value: 'pro',
    text: 'Pro',
    content: <Badge tone="violet" icon={Info} label="Popular" />,
  },
  {
    value: 'team',
    text: 'Team',
    content: <Badge tone="blue" icon={Info} label="New" />,
  },
] as const satisfies readonly SelectOption<string>[];

// Every hour of the day, enough for the list to scroll.
const START_TIMES = Array.from({ length: 24 }, (_, hour) => {
  const time = `${String(hour).padStart(2, '0')}:00`;
  return { value: time, text: time };
}) satisfies readonly SelectOption<string>[];

const DESCRIPTION_MAX_LENGTH = 75;

function LimitedTextareaDemo({ initialText }: { initialText: string }) {
  const [text, setText] = useState(initialText);
  return (
    <Textarea
      label="Description"
      value={text}
      onChange={(event) => setText(event.target.value)}
      corner={
        <RemainingCharacters text={text} maxLength={DESCRIPTION_MAX_LENGTH} />
      }
    />
  );
}

const APPLIED_ON = new Date(2026, 11, 2, 9, 30);
const APPLIED_BY = new Date(2026, 11, 10, 8);

const APPLIED_ON_PRESETS = [
  { value: 'last-7-days', text: 'Last 7 days', shortText: '7 days' },
  { value: 'last-30-days', text: 'Last 30 days', shortText: '30 days' },
] as const;

type AppliedOnRange = EnteredDateTimeRange<
  (typeof APPLIED_ON_PRESETS)[number]['value']
>;

function DateTimeDemo({
  initialValue = null,
  ...props
}: Omit<ComponentProps<typeof DateTimeField>, 'value' | 'onChange'> & {
  initialValue?: EnteredDateTime;
}) {
  const [value, setValue] = useState(initialValue);
  return <DateTimeField {...props} value={value} onChange={setValue} />;
}

function DateTimeRangeDemo({
  initialValue,
  ...props
}: {
  initialValue?: Partial<AppliedOnRange>;
  hint?: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState<AppliedOnRange>({
    preset: null,
    from: null,
    to: null,
    ...initialValue,
  });
  return (
    <DateTimeRangeField
      {...props}
      label="Applied On"
      presets={APPLIED_ON_PRESETS}
      value={value}
      onChange={setValue}
    />
  );
}

function NumberRangeDemo({
  minimum = '60',
  error,
  ...props
}: {
  minimum?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <RangeFieldset {...props} label="Price">
      <TextField label="Minimum" icon={Euro} defaultValue={minimum} />
      <TextField label="Maximum" icon={Euro} defaultValue="80" error={error} />
    </RangeFieldset>
  );
}

function SelectDemo<Value extends string>({
  initialValue = null,
  ...props
}: Omit<ComponentProps<typeof Select<Value>>, 'value' | 'onChange'> & {
  initialValue?: Value | null;
}) {
  const [value, setValue] = useState(initialValue);
  return <Select {...props} value={value} onChange={setValue} />;
}

// Reports each Apply beside the field, so a test can see what it handed over.
function MultiSelectDemo<Value extends string>({
  label,
  options,
  initialValue = [],
}: {
  label: string;
  options: readonly SelectOption<Value>[];
  initialValue?: readonly Value[];
}) {
  const [value, setValue] = useState(initialValue);
  const [applied, setApplied] = useState<string>();
  return (
    <>
      <MultiSelect
        label={label}
        options={options}
        value={value}
        onChange={(next) => {
          setValue(next);
          setApplied(next.join(', '));
        }}
        placeholder={`Any ${label.toLowerCase()}`}
        describeCount={(count) => `${count} ${label.toLowerCase()}s`}
      />
      {applied !== undefined && (
        <output className={pageStyles.label}>
          Applied: {applied === '' ? 'none' : applied}
        </output>
      )}
    </>
  );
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
