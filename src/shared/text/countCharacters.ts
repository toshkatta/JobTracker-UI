// In Unicode code points, as the API counts text: an emoji such as 🚀 counts
// as one character, where JavaScript's `length` counts two.
export function countCharacters(text: string) {
  return [...text].length;
}
