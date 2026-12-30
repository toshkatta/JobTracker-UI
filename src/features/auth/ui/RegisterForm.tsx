import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';

import {
  mapProblemToFormErrors,
  type Problem,
} from '@/shared/api/problemErrors.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { Mail } from '@/shared/ui/icons.ts';
import { CANT_REACH_SERVER } from '@/shared/ui/messages.ts';
import { notify } from '@/shared/ui/notify.ts';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

import { useRegister, type RegisterOutcome } from '../api/userMutations.ts';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_TOO_SHORT,
  REGISTER_FIELDS,
  registerFormSchema,
  type RegisterFormValues,
} from '../domain/registerForm.ts';
import { AuthFormError } from './AuthFormError.tsx';
import { useGoToReturnPath } from './useGoToReturnPath.ts';
import { useRateLimitWait } from './useRateLimitWait.ts';

type RegisterFormProps = {
  returnPath?: string;
};

// Its error holds a link, so it is shown by type rather than by message.
const EMAIL_TAKEN = 'emailTaken';

export function RegisterForm({ returnPath }: RegisterFormProps) {
  const { mutateAsync: registerAndLogIn, variables: sentValues } =
    useRegister();
  const goToReturnPath = useGoToReturnPath();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { email: '', password: '', passwordConfirmation: '' },
  });
  const { wait, isWaiting, showRateLimit } = useRateLimitWait({
    showFormError: (message) => setError('root', { message }),
  });

  async function submitRegistration(values: RegisterFormValues) {
    const result = await registerAndLogIn(values);
    if (result.outcome === 'rejected') {
      showBackendErrors(result.problem);
      return;
    }
    if (result.outcome === 'rateLimited') {
      showRateLimit(result.retryAfterSeconds);
      return;
    }
    await showRegisterOutcome[result.outcome]({ email: values.email });
  }

  const showRegisterOutcome = {
    loggedIn: () => goToReturnPath(returnPath),
    emailTaken: () => {
      setError('email', { type: EMAIL_TAKEN }, { shouldFocus: true });
    },
    // The User now exists, so registering again would only be refused.
    registeredButNotLoggedIn: async ({ email }) => {
      notify.info('Your account was created. Log in to continue.');
      await navigate({
        to: '/login',
        search: { returnPath },
        state: { carriedEmail: email },
      });
    },
    unreachable: () => {
      setError('root', {
        message: CANT_REACH_SERVER,
      });
    },
    failed: () => {
      setError('root', {
        message:
          "Something went wrong and your account wasn't created. Try again in a moment.",
      });
    },
  } satisfies Record<
    Exclude<RegisterOutcome['outcome'], 'rejected' | 'rateLimited'>,
    (options: { email: string }) => unknown
  >;

  function showBackendErrors(problem: Problem) {
    const { fieldErrors, formError } = mapProblemToFormErrors({
      problem,
      fields: REGISTER_FIELDS,
    });
    fieldErrors.forEach(({ field, message }, index) => {
      setError(field, { message }, { shouldFocus: index === 0 });
    });
    if (formError !== undefined) {
      setError('root', { message: formError });
    }
  }

  return (
    <Form onSubmit={handleSubmit(submitRegistration)}>
      <AuthFormError wait={wait} message={errors.root?.message} />
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        icon={Mail}
        autoComplete="email"
        error={
          errors.email?.type === EMAIL_TAKEN ? (
            <>
              An account with this email already exists.{' '}
              <Link
                to="/login"
                search={{ returnPath }}
                state={{ carriedEmail: sentValues?.email }}
              >
                Log in instead
              </Link>
              .
            </>
          ) : (
            errors.email?.message
          )
        }
      />
      <PasswordField
        {...register('password', { deps: 'passwordConfirmation' })}
        label="Password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        isHintHidden={errors.password?.message === PASSWORD_TOO_SHORT}
        autoComplete="new-password"
        error={errors.password?.message}
      />
      <PasswordField
        {...register('passwordConfirmation', { deps: 'password' })}
        label="Confirm password"
        autoComplete="new-password"
        error={errors.passwordConfirmation?.message}
      />
      <Button
        type="submit"
        variant="primary"
        isFullWidth
        isLoading={isSubmitting}
        disabled={isWaiting}
      >
        Create account
      </Button>
    </Form>
  );
}
