// A space-separated list, such as a className or aria-describedby, of the
// tokens that are set. A conditional token is written as `isX && token`.
export function joinTokens(tokens: readonly (string | false | undefined)[]) {
  return tokens
    .filter((token) => token !== false && token !== undefined && token !== '')
    .join(' ');
}
