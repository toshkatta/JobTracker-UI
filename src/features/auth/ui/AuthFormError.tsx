import { FormError } from '@/shared/ui/FormError.tsx';

type AuthFormErrorProps = {
  // The time left while the API refuses this form's requests.
  wait: string | undefined;
  message: string | undefined;
};

export function AuthFormError({ wait, message }: AuthFormErrorProps) {
  if (wait !== undefined) {
    return (
      <FormError>
        Too many attempts. Try again in{' '}
        {/* Read out with the message when it appears, not again on every tick. */}
        <span aria-live="off">{wait}</span>.
      </FormError>
    );
  }
  return message === undefined ? undefined : <FormError>{message}</FormError>;
}
