let heldAnswers: readonly (() => void)[] = [];

// Lets a handler answer only once the test allows it, to see a request's
// loading state: `await answerAllowed` in the handler, then `allowAnswer()`.
export function holdsAnswer() {
  let allowAnswer = () => {};
  const answerAllowed = new Promise<void>((resolve) => {
    allowAnswer = resolve;
  });
  heldAnswers = [...heldAnswers, allowAnswer];
  return { answerAllowed, allowAnswer };
}

// For the cleanup after each test. Not onTestFinished: it runs after the
// cleanup, which would already have failed waiting for the held request.
export function allowHeldAnswers() {
  heldAnswers.forEach((allowAnswer) => {
    allowAnswer();
  });
  heldAnswers = [];
}
