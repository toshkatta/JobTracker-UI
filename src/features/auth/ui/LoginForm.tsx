import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/Button.tsx';
import { Form } from '@/shared/ui/Form.tsx';
import { FormError } from '@/shared/ui/FormError.tsx';
import { Mail } from '@/shared/ui/icons.ts';
import { PasswordField } from '@/shared/ui/PasswordField.tsx';
import { TextField } from '@/shared/ui/TextField.tsx';

import { useLogIn } from '../api/sessionMutations.ts';
import { loginFormSchema, type LoginFormValues } from '../domain/loginForm.ts';
import { HOME_PATH } from '../domain/returnPath.ts';

type LoginFormProps = {
  returnPath?: string;
};

export function LoginForm({ returnPath }: LoginFormProps) {
  const { mutateAsync: logIn } = useLogIn();
  // `from` does nothing at run time when navigating by href; the router's
  // types need it to let `to` be left out.
  const navigate = useNavigate({ from: '/login' });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  async function submitLogin(values: LoginFormValues) {
    const outcome = await logIn(values);
    if (outcome === 'loggedIn') {
      await navigate({ href: returnPath ?? HOME_PATH });
      return;
    }
    // A root error lasts until the next submit.
    setError('root', {
      message:
        outcome === 'invalidCredentials'
          ? 'The email or password is incorrect.'
          : "Something went wrong and you weren't logged in. Try again in a moment.",
    });
  }

  return (
    <Form onSubmit={handleSubmit(submitLogin)}>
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
        autoComplete="current-password"
        error={errors.password?.message}
      />
      <Button
        type="submit"
        variant="primary"
        isFullWidth
        isLoading={isSubmitting}
      >
        Log in
      </Button>
    </Form>
  );
}
