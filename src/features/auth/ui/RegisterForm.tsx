import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/Button.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { FormError } from '@/shared/ui/FormError.tsx';
import { Mail } from '@/shared/ui/icons.ts';
import { notify } from '@/shared/ui/notify.ts';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

import { useRegister, type RegisterOutcome } from '../api/userMutations.ts';
import {
  mapProblemToFormErrors,
  type Problem,
} from '../domain/problemErrors.ts';
import {
  PASSWORD_MIN_LENGTH,
  REGISTER_FIELDS,
  registerFormSchema,
  type RegisterFormValues,
} from '../domain/registerForm.ts';
import { useGoToReturnPath } from './useGoToReturnPath.ts';

type RegisterFormProps = {
  returnPath?: string;
};

export function RegisterForm({ returnPath }: RegisterFormProps) {
  const { mutateAsync: registerAndLogIn } = useRegister();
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

  async function submitRegistration(values: RegisterFormValues) {
    const result = await registerAndLogIn(values);
    if (result.outcome === 'rejected') {
      showBackendErrors(result.problem);
      return;
    }
    await showRegisterOutcome[result.outcome]();
  }

  const showRegisterOutcome = {
    loggedIn: () => goToReturnPath(returnPath),
    emailTaken: () => {
      setError(
        'email',
        {
          message: 'An account with this email already exists. Log in instead.',
        },
        { shouldFocus: true },
      );
    },
    // The User now exists, so registering again would only be refused.
    registeredButNotLoggedIn: async () => {
      notify.info('Your account was created. Log in to continue.');
      await navigate({ to: '/login', search: { returnPath } });
    },
    // A root error lasts until the next submit.
    failed: () => {
      setError('root', {
        message:
          "Something went wrong and your account wasn't created. Try again in a moment.",
      });
    },
  } satisfies Record<
    Exclude<RegisterOutcome['outcome'], 'rejected'>,
    () => unknown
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
      {errors.root?.message !== undefined && (
        <FormError>{errors.root.message}</FormError>
      )}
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
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        autoComplete="new-password"
        error={errors.password?.message}
      />
      <PasswordField
        {...register('passwordConfirmation')}
        label="Confirm password"
        autoComplete="new-password"
        error={errors.passwordConfirmation?.message}
      />
      <Button
        type="submit"
        variant="primary"
        isFullWidth
        isLoading={isSubmitting}
      >
        Create account
      </Button>
    </Form>
  );
}
