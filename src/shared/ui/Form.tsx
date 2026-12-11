import type { ComponentPropsWithRef } from 'react';

import styles from './Form.module.css';

// The app validates every form itself, so the browser's validation is off.
export function Form(
  formProps: Omit<ComponentPropsWithRef<'form'>, 'className'>,
) {
  return <form {...formProps} noValidate className={styles.form} />;
}
