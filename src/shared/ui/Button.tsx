import {
  useId,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';

import type { Icon } from './icons.ts';
import { IconSwap } from './IconSwap.tsx';
import { joinTokens } from './joinTokens.ts';
import { Spinner } from './Spinner.tsx';
import { Tooltip } from './Tooltip.tsx';
import { useFocusAfterLoading } from './useFocusAfterLoading.ts';

import styles from './Button.module.css';

// Colours the icon, and an icon-only button's background under the pointer;
// the label and the spinner keep the text colour.
type IconTone = 'accent' | 'blue' | 'red';

// With only an icon, the label is the accessible name and tooltip. A filled
// button (primary, danger) sets its icon's colour, so it takes no tone.
type ButtonContent =
  | {
      children: ReactNode;
      icon?: Icon;
      label?: never;
      variant?: 'secondary' | 'ghost';
      iconTone?: IconTone;
    }
  | {
      children: ReactNode;
      icon?: Icon;
      label?: never;
      variant: 'primary' | 'danger';
      iconTone?: never;
    }
  | {
      children?: never;
      icon: Icon;
      label: string;
      variant?: never;
      iconTone?: IconTone;
    };

type ButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'aria-label' | 'aria-labelledby'
> &
  ButtonContent & {
    // A request is running: the button can't be pressed again.
    isLoading?: boolean;
    // Medium is for icon-only buttons in a page header.
    iconSize?: 'small' | 'medium';
    isFullWidth?: boolean;
    // The label at the start of a full-width button, as in a menu's row.
    isStartAligned?: boolean;
    // As tall as a field, for a button beside one.
    isFieldHeight?: boolean;
    // Names the icon of a button whose icon changes, to animate each change.
    iconName?: string;
  };

export function Button({
  children,
  icon: LeadingIcon,
  label,
  variant,
  isLoading = false,
  iconSize = 'small',
  iconTone,
  isFullWidth = false,
  isStartAligned = false,
  isFieldHeight = false,
  iconName,
  disabled = false,
  type = 'button',
  className,
  ref,
  ...buttonProps
}: ButtonProps) {
  const labelId = useId();
  // The hook below needs a ref, whether or not the caller passes one.
  const buttonRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle<HTMLButtonElement | null, HTMLButtonElement | null>(
    ref,
    () => buttonRef.current,
    [],
  );
  useFocusAfterLoading({ buttonRef, isLoading });
  const isIconOnly = children === undefined;
  const look = isIconOnly ? 'ghost' : (variant ?? 'secondary');
  // A loading button's spinner sits beside the label. A button with no icon
  // keeps room for it all the time, so its width doesn't change.
  const shouldReserveSpinnerRoom = LeadingIcon === undefined && !isLoading;
  const isUnavailable = disabled || isLoading;

  const shownIcon = isLoading ? (
    <Spinner size={iconSize} />
  ) : (
    LeadingIcon !== undefined && (
      <LeadingIcon aria-hidden className={styles.icon} />
    )
  );

  const button = (
    <button
      {...buttonProps}
      ref={buttonRef}
      type={type}
      disabled={isUnavailable}
      aria-busy={isLoading || undefined}
      aria-label={label}
      // The label alone names the button, not the spinner's "Loading".
      aria-labelledby={isIconOnly ? undefined : labelId}
      className={joinTokens([
        styles.button,
        styles[look],
        isIconOnly && styles.iconOnly,
        iconTone !== undefined && styles[iconTone],
        isIconOnly && iconTone !== undefined && styles.tonedIconOnly,
        iconSize === 'medium' && styles.mediumIcon,
        isFullWidth && styles.fullWidth,
        isStartAligned && styles.startAligned,
        isFieldHeight && styles.fieldHeight,
        shouldReserveSpinnerRoom && styles.spinnerRoom,
        className,
      ])}
    >
      {iconName === undefined ? (
        shownIcon
      ) : (
        <IconSwap name={isLoading ? 'loading' : iconName}>{shownIcon}</IconSwap>
      )}
      {!isIconOnly && <span id={labelId}>{children}</span>}
    </button>
  );

  // The tooltip is turned off rather than removed while the button can't be
  // pressed, so the button isn't remounted.
  return label !== undefined ? (
    <Tooltip text={label} disabled={isUnavailable}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
