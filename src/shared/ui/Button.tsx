import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';

import styles from './Button.module.css';
import type { Icon } from './icons.ts';
import { joinTokens } from './joinTokens.ts';
import { Spinner } from './Spinner.tsx';
import { Tooltip } from './Tooltip.tsx';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

// A button shows a text label, optionally after an icon. A button with only an
// icon must have a label instead: its accessible name and its tooltip.
type ButtonContent =
  | { children: ReactNode; icon?: Icon; label?: never }
  | { children?: never; icon: Icon; label: string };

type ButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'aria-label' | 'aria-labelledby'
> &
  ButtonContent & {
    variant?: ButtonVariant;
    // A request is running: the button can't be pressed again.
    isLoading?: boolean;
    // Medium is for icon-only buttons in a page header.
    iconSize?: 'small' | 'medium';
    // Fills the width of its container, as a single-column form's submit does.
    isFullWidth?: boolean;
  };

export function Button({
  children,
  icon: LeadingIcon,
  label,
  variant = 'secondary',
  isLoading = false,
  iconSize = 'small',
  isFullWidth = false,
  disabled = false,
  type = 'button',
  className,
  ...buttonProps
}: ButtonProps) {
  const labelId = useId();
  const isIconOnly = children === undefined;
  // A loading button's spinner sits beside the label. A button with no icon
  // keeps room for it all the time, so its width doesn't change.
  const shouldReserveSpinnerRoom = LeadingIcon === undefined && !isLoading;
  const isUnavailable = disabled || isLoading;

  const button = (
    <button
      {...buttonProps}
      type={type}
      disabled={isUnavailable}
      aria-busy={isLoading || undefined}
      aria-label={label}
      // The label alone names the button, not the spinner's "Loading".
      aria-labelledby={isIconOnly ? undefined : labelId}
      className={joinTokens([
        styles.button,
        styles[variant],
        isIconOnly && styles.iconOnly,
        iconSize === 'medium' && styles.mediumIcon,
        isFullWidth && styles.fullWidth,
        shouldReserveSpinnerRoom && styles.spinnerRoom,
        className,
      ])}
    >
      {isLoading ? (
        <Spinner size={iconSize} />
      ) : (
        LeadingIcon !== undefined && (
          <LeadingIcon aria-hidden className={styles.icon} />
        )
      )}
      {!isIconOnly && <span id={labelId}>{children}</span>}
    </button>
  );

  // The tooltip is turned off rather than removed while the button can't be
  // pressed, so the button isn't remounted and keeps its focus.
  return label !== undefined ? (
    <Tooltip text={label} disabled={isUnavailable}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
