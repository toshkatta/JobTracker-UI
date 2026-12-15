// A character that can't be seen in the source, such as a no-break space, is
// written as a named constant from src/shared/text/characters.ts instead.

const INVISIBLE_CHARACTER =
  /[\u00A0\u00AD\u1680\u2000-\u200B\u2028\u2029\u202F\u205F\u2060\u3000\uFEFF]/g;

export const noInvisibleCharacters = {
  meta: {
    type: 'problem',
    docs: { description: 'Invisible characters are named constants' },
    messages: {
      invisible:
        "U+{{code}} can't be seen here. Use a named constant from src/shared/text/characters.ts, or its \\u escape there.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        const { sourceCode } = context;
        for (const match of sourceCode.text.matchAll(INVISIBLE_CHARACTER)) {
          context.report({
            loc: {
              start: sourceCode.getLocFromIndex(match.index),
              end: sourceCode.getLocFromIndex(match.index + 1),
            },
            messageId: 'invisible',
            data: { code: getCodePoint(match[0]) },
          });
        }
      },
    };
  },
};

function getCodePoint(character) {
  return character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
}
