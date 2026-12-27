import type { ComponentProps } from 'react';

import { Euro } from '@/shared/ui/icons.ts';
import { TextField } from '@/shared/ui/TextField.tsx';

type SalaryFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'icon' | 'inputMode' | 'autoComplete'
>;

// Holds text, for `salaryTextSchema` to read.
export function SalaryField(props: SalaryFieldProps) {
  return (
    <TextField {...props} icon={Euro} inputMode="numeric" autoComplete="off" />
  );
}
