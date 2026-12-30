import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/Button.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { Mail } from '@/shared/ui/icons.ts';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';
import { watchFocus } from '@/shared/ui/watchFocus.ts';

import { useLogIn, type LoginOutcome } from '../api/sessionMutations.ts';
import { loginFormSchema, type LoginFormValues } from '../domain/loginForm.ts';
import { AuthFormError } from './AuthFormError.tsx';
import { useGoToReturnPath } from './useGoToReturnPath.ts';
import { useRateLimitWait } from './useRateLimitWait.ts';

type LoginFormProps = {
  returnPath?: string;
};

export function LoginForm({ returnPath }: LoginFormProps) {
  const { mutateAsync: logIn } = useLogIn();
  const goToReturnPath = useGoToReturnPath();
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });
  const { wait, isWaiting, showRateLimit } = useRateLimitWait({
    showFormError: (message) => setError('root', { message }),
  });

  async function submitLogin(values: LoginFormValues) {
    const focusWatch = watchFocus();
    const result = await logIn(values);
    const { hasMoved: hasMovedFocus } = focusWatch.stop();
    if (result.outcome === 'rateLimited') {
      showRateLimit(result.retryAfterSeconds);
      return;
    }
    await showLoginOutcome[result.outcome]({ hasMovedFocus });
  }

  const showLoginOutcome = {
    loggedIn: () => goToReturnPath(returnPath),
    invalidCredentials: ({ hasMovedFocus }) => {
      setError('root', { message: 'The email or password is incorrect.' });
      if (!hasMovedFocus) {
        setFocus('password', { shouldSelect: true });
      }
    },
    unreachable: () => {
      setError('root', {
        message: CANT_REACH_SERVER,
      });
    },
    failed: () => {
      setError('root', {
        message:
          "Something went wrong and you weren't logged in. Try again in a moment.",
      });
    },
  } satisfies Record<
    Exclude<LoginOutcome['outcome'], 'rateLimited'>,
    (options: { hasMovedFocus: boolean }) => unknown
  >;

  return (
    <Form onSubmit={handleSubmit(submitLogin)}>
      <AuthFormError wait={wait} message={errors.root?.message} />
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        icon={Mail}
        autoComplete="email"
        error={errors.email?.message}
      />
      <PasswordField
        {...register('password')}
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
      />
      <Button
        type="submit"
        variant="primary"
        isFullWidth
        isLoading={isSubmitting}
        disabled={isWaiting}
      >
        Log in
      </Button>
    </Form>
  );
}
