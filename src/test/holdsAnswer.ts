import { onTestFinished } from 'vitest';

// Lets a handler answer only once the test allows it, to see a request's
// loading state: `await answerAllowed` in the handler, then `allowAnswer()`.
export function holdsAnswer() {
  let allowAnswer = () => {};
  const answerAllowed = new Promise<void>((resolve) => {
    allowAnswer = resolve;
  });
  // Also when the test fails first, so its request can't fail the next tests.
  onTestFinished(allowAnswer);
  return { answerAllowed, allowAnswer };
}
