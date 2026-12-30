// CODING_STANDARDS.md, "Text queries match exactly or look inside a landmark".
// Flags a `getByText` on the whole page that also matches longer text.

const WHOLE_PAGE = new Set(['screen', 'page']);

export const exactTextQuery = {
  meta: {
    type: 'problem',
    docs: { description: 'A text query on the whole page is exact' },
    messages: {
      inexactText:
        'This also matches longer text. Pass { exact: true }, or look inside a landmark (CODING_STANDARDS.md, "Tests").',
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        const [text, options] = node.arguments;
        if (
          callee.type === 'MemberExpression' &&
          callee.property.name === 'getByText' &&
          WHOLE_PAGE.has(callee.object.name) &&
          text?.regex === undefined &&
          !isExact(options)
        ) {
          context.report({ node, messageId: 'inexactText' });
        }
      },
    };
  },
};

function isExact(options) {
  return (
    options?.type === 'ObjectExpression' &&
    options.properties.some(
      ({ key, value }) => key?.name === 'exact' && value.value === true,
    )
  );
}
