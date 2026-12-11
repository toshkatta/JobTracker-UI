// Lets a handler answer only once the test allows it, to see a request's
// loading state: `await answerAllowed` in the handler, then `allowAnswer()`.
export function holdsAnswer() {
  let allowAnswer = () => {};
  const answerAllowed = new Promise<void>((resolve) => {
    allowAnswer = resolve;
  });
  return { answerAllowed, allowAnswer };
}
