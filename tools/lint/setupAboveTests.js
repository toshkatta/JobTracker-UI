// CODING_STANDARDS.md, "Entry points first": test files keep their setup and
// helpers above the tests, so a test's inputs are found where the rule says.

const TEST_CALLS = new Set(['it', 'test', 'describe']);
const SETUP_HOOKS = new Set([
  'beforeAll',
  'beforeEach',
  'afterAll',
  'afterEach',
]);
const DECLARATIONS = new Set([
  'VariableDeclaration',
  'FunctionDeclaration',
  'ClassDeclaration',
]);

export const setupAboveTests = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Test setup and helpers sit above the first test' },
    messages: {
      setupBelowTest:
        'Setup sits below the first test. Move it above (CODING_STANDARDS.md, "Entry points first").',
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        const firstTestIndex = program.body.findIndex((statement) =>
          TEST_CALLS.has(getCalledName(statement)),
        );
        if (firstTestIndex === -1) {
          return;
        }
        for (const statement of program.body.slice(firstTestIndex + 1)) {
          if (
            DECLARATIONS.has(statement.type) ||
            SETUP_HOOKS.has(getCalledName(statement))
          ) {
            context.report({ node: statement, messageId: 'setupBelowTest' });
          }
        }
      },
    };
  },
};

// The root name of a call statement: `it`, for `it.each([...])('…', fn)` too.
function getCalledName(statement) {
  if (
    statement.type !== 'ExpressionStatement' ||
    statement.expression.type !== 'CallExpression'
  ) {
    return undefined;
  }
  let callee = statement.expression.callee;
  while (
    callee.type === 'CallExpression' ||
    callee.type === 'MemberExpression'
  ) {
    callee = callee.type === 'CallExpression' ? callee.callee : callee.object;
  }
  return callee.type === 'Identifier' ? callee.name : undefined;
}
