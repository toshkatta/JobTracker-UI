// An oxlint JS plugin rule (ESLint rule format) enforcing CODING_STANDARDS.md,
// "One exported component per file". A component is an exported PascalCase
// function: a function declaration, an arrow or function expression, or one
// wrapped in memo, forwardRef or lazy. Private helper components don't count.

const COMPONENT_NAME = /^[A-Z](?=[A-Za-z0-9]*[a-z])[A-Za-z0-9]*$/;
const COMPONENT_WRAPPERS = new Set(['memo', 'forwardRef', 'lazy']);

function isWrapperCall(node) {
  if (node.type !== 'CallExpression') {
    return false;
  }
  const { callee } = node;
  const name =
    callee.type === 'MemberExpression' ? callee.property.name : callee.name;
  return COMPONENT_WRAPPERS.has(name);
}

function isComponentValue(node) {
  return (
    node !== null &&
    node !== undefined &&
    (node.type === 'ArrowFunctionExpression' ||
      node.type === 'FunctionExpression' ||
      isWrapperCall(node))
  );
}

// The top-level components a statement declares, as identifier nodes.
function declaredComponents(statement) {
  if (statement === null || statement === undefined) {
    return [];
  }
  if (statement.type === 'FunctionDeclaration') {
    return statement.id !== null && COMPONENT_NAME.test(statement.id.name)
      ? [statement.id]
      : [];
  }
  if (statement.type === 'VariableDeclaration') {
    return statement.declarations
      .filter(
        (declarator) =>
          declarator.id.type === 'Identifier' &&
          COMPONENT_NAME.test(declarator.id.name) &&
          isComponentValue(declarator.init),
      )
      .map((declarator) => declarator.id);
  }
  return [];
}

export const oneExportedComponent = {
  meta: {
    type: 'suggestion',
    docs: { description: 'One exported component per file' },
    messages: {
      extraComponent:
        '"{{name}}" is a second exported component in this file. Move it to {{name}}.tsx (CODING_STANDARDS.md, "One exported component per file").',
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        const localComponents = new Map();
        for (const statement of program.body) {
          const declaration =
            statement.type === 'ExportNamedDeclaration'
              ? statement.declaration
              : statement;
          for (const id of declaredComponents(declaration)) {
            localComponents.set(id.name, id);
          }
        }

        const exported = [];
        for (const statement of program.body) {
          if (statement.type !== 'ExportNamedDeclaration') {
            continue;
          }
          exported.push(...declaredComponents(statement.declaration));
          // `export { Tooltip, TooltipProvider };`
          if (statement.source === null) {
            for (const specifier of statement.specifiers) {
              if (localComponents.has(specifier.local.name)) {
                exported.push(specifier.exported);
              }
            }
          }
        }

        for (const node of exported.slice(1)) {
          context.report({
            node,
            messageId: 'extraComponent',
            data: { name: node.name },
          });
        }
      },
    };
  },
};
