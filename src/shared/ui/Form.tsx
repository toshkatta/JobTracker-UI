import type { ComponentPropsWithRef } from 'react';

import { joinTokens } from './joinTokens.ts';

import styles from './Form.module.css';

// The app validates every form itself, so the browser's validation is off.
export function Form({
  className,
  ...formProps
}: ComponentPropsWithRef<'form'>) {
  return (
    <form
      {...formProps}
      noValidate
      className={joinTokens([styles.form, className])}
    />
  );
}
