// The last character as the User sees it: "é" or a flag emoji can be several
// code points, which split apart would be drawn wrong.
export function splitLastCharacter(text: string) {
  const lastIndex = Array.from(
    new Intl.Segmenter().segment(text),
    ({ index }) => index,
  ).at(-1);
  return { start: text.slice(0, lastIndex), last: text.slice(lastIndex) };
}
