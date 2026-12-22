// The first frame applies a change; by the second, the scroll or animation it
// starts has begun.
export async function waitTwoFrames() {
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}
