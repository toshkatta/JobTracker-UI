// CODING_STANDARDS.md, "A function that returns a stored or current value
// starts with get". Flags `read…` and `load…` functions that return a value.

const ACTION_PREFIX = /^(read|load)[A-Z]/;

function returnsValue(fn) {
  if (fn.body.type !== 'BlockStatement') {
    return true;
  }
  return fn.body.body.some(
    (statement) => statement.type === 'ReturnStatement' && statement.argument,
  );
}

export const getterPrefix = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Getters start with get' },
    messages: {
      readPrefix:
        '"{{name}}" returns a value, so it starts with get (CODING_STANDARDS.md, "Naming").',
    },
    schema: [],
  },
  create(context) {
    function check(id, fn) {
      if (id && ACTION_PREFIX.test(id.name) && returnsValue(fn)) {
        context.report({
          node: id,
          messageId: 'readPrefix',
          data: { name: id.name },
        });
      }
    }

    return {
      FunctionDeclaration(node) {
        check(node.id, node);
      },
      VariableDeclarator(node) {
        const { init } = node;
        if (
          node.id.type === 'Identifier' &&
          (init?.type === 'ArrowFunctionExpression' ||
            init?.type === 'FunctionExpression')
        ) {
          check(node.id, init);
        }
      },
    };
  },
};
