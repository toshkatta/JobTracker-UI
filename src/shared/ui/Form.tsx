import type { ComponentPropsWithRef } from 'react';

import styles from './Form.module.css';

// A form's fields and buttons, stacked. The app validates every form itself
// and shows its own messages, so the browser's validation is off.
export function Form(
  formProps: Omit<ComponentPropsWithRef<'form'>, 'className'>,
) {
  return <form {...formProps} noValidate className={styles.form} />;
}
