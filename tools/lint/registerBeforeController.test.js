import { registerBeforeController } from './registerBeforeController.js';
import { ruleTester } from './ruleTester.js';

const tsx = { filename: 'src/Example.tsx' };

ruleTester.run('register-before-controller', registerBeforeController, {
  valid: [
    {
      ...tsx,
      code: "const Form = () => <><input {...register('a')} /><Controller name='b' /></>;",
    },
    {
      ...tsx,
      code: "const Form = () => <><Controller name='a' /><Controller name='b' /></>;",
    },
    // A field in a child component registers when that child renders, after
    // the <Controller> above it.
    {
      ...tsx,
      code: "function Form() { return <><Controller name='a' /><Rest register={register} /></>; }\nfunction Rest({ register }) { return <input {...register('b')} />; }",
    },
  ],
  invalid: [
    {
      ...tsx,
      code: "const Form = () => <><Controller name='a' render={() => <input />} /><input {...register('b')} /></>;",
      errors: [{ messageId: 'registeredTooEarly' }],
    },
    {
      ...tsx,
      code: "function Form() { return <><Controller name='a' /><input {...form.register('b')} /></>; }",
      errors: [{ messageId: 'registeredTooEarly' }],
    },
    {
      ...tsx,
      code: "const Form = () => <><Controller name='a' />{names.map((name) => <input {...register(name)} />)}</>;",
      errors: [{ messageId: 'registeredTooEarly' }],
    },
    {
      ...tsx,
      code: "const Form = () => <>{names.map((name) => <Controller name={name} />)}<input {...register('b')} /></>;",
      errors: [{ messageId: 'registeredTooEarly' }],
    },
  ],
});
