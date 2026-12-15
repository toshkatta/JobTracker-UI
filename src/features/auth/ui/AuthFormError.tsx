import { ErrorMessage } from '@/shared/ui/ErrorMessage.tsx';

type AuthFormErrorProps = {
  // The time left while the API refuses this form's requests.
  wait: string | undefined;
  message: string | undefined;
};

export function AuthFormError({ wait, message }: AuthFormErrorProps) {
  if (wait !== undefined) {
    return (
      <ErrorMessage>
        Too many attempts. Try again in{' '}
        {/* Read out with the message when it appears, not again on every tick. */}
        <span aria-live="off">{wait}</span>.
      </ErrorMessage>
    );
  }
  return message === undefined ? undefined : (
    <ErrorMessage>{message}</ErrorMessage>
  );
}
