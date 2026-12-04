// An oxlint JS plugin (ESLint rule format) enforcing CODING_STANDARDS.md,
// "Booleans start with is, has, can or should". oxlint has no type
// information, so the rule only flags names it can see are booleans: a
// `boolean` annotation, a boolean default, `useState(true | false)`, or a
// variable set from a comparison, a negation or a boolean literal.

const BOOLEAN_PREFIX = /^(is|has|can|should)[A-Z]/;
const COMPARISON_OPERATORS = new Set([
  '===',
  '!==',
  '==',
  '!=',
  '<',
  '>',
  '<=',
  '>=',
  'in',
  'instanceof',
]);

function isBooleanType(typeNode) {
  if (typeNode === undefined || typeNode === null) {
    return false;
  }
  if (typeNode.type === 'TSBooleanKeyword') {
    return true;
  }
  // `boolean | undefined` and the like.
  return (
    typeNode.type === 'TSUnionType' &&
    typeNode.types.some((member) => member.type === 'TSBooleanKeyword') &&
    typeNode.types.every(
      (member) =>
        member.type === 'TSBooleanKeyword' ||
        member.type === 'TSUndefinedKeyword' ||
        member.type === 'TSNullKeyword' ||
        (member.type === 'TSLiteralType' &&
          typeof member.literal.value === 'boolean'),
    )
  );
}

function isBooleanLiteral(node) {
  return node?.type === 'Literal' && typeof node.value === 'boolean';
}

function isBooleanExpression(node) {
  if (node === undefined || node === null) {
    return false;
  }
  switch (node.type) {
    case 'Literal':
      return typeof node.value === 'boolean';
    case 'UnaryExpression':
      return node.operator === '!';
    case 'BinaryExpression':
      return COMPARISON_OPERATORS.has(node.operator);
    case 'LogicalExpression':
      return (
        (node.operator === '&&' || node.operator === '||') &&
        isBooleanExpression(node.left) &&
        isBooleanExpression(node.right)
      );
    default:
      return false;
  }
}

function isUseStateWithBoolean(node) {
  return (
    node?.type === 'CallExpression' &&
    ((node.callee.type === 'Identifier' && node.callee.name === 'useState') ||
      (node.callee.type === 'MemberExpression' &&
        node.callee.property.name === 'useState')) &&
    isBooleanLiteral(node.arguments[0])
  );
}

const booleanPrefix = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Booleans start with is, has, can or should',
    },
    messages: {
      missingPrefix:
        'Boolean "{{name}}" should start with is, has, can or should (CODING_STANDARDS.md, "Naming").',
    },
    schema: [
      {
        type: 'object',
        properties: {
          // Names a platform or library fixes, such as `disabled`.
          allow: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const allowed = new Set(context.options[0]?.allow ?? []);

    function check(node, name) {
      if (
        name === undefined ||
        BOOLEAN_PREFIX.test(name) ||
        allowed.has(name)
      ) {
        return;
      }
      context.report({ node, messageId: 'missingPrefix', data: { name } });
    }

    return {
      // `type Props = { loading?: boolean }`
      TSPropertySignature(node) {
        if (
          node.key.type === 'Identifier' &&
          isBooleanType(node.typeAnnotation?.typeAnnotation)
        ) {
          check(node.key, node.key.name);
        }
      },
      // `function f(loading: boolean)` and `const loading: boolean = …`
      Identifier(node) {
        if (isBooleanType(node.typeAnnotation?.typeAnnotation)) {
          check(node, node.name);
        }
      },
      // `{ loading = false }` in a destructured parameter or variable.
      AssignmentPattern(node) {
        if (node.left.type === 'Identifier' && isBooleanLiteral(node.right)) {
          check(node.left, node.left.name);
        }
      },
      VariableDeclarator(node) {
        // `const [loading, setLoading] = useState(false)`
        if (
          node.id.type === 'ArrayPattern' &&
          isUseStateWithBoolean(node.init)
        ) {
          const [state] = node.id.elements;
          if (state?.type === 'Identifier') {
            check(state, state.name);
          }
          return;
        }
        // `const ready = count > 0`
        if (
          node.id.type === 'Identifier' &&
          node.id.typeAnnotation === undefined &&
          isBooleanExpression(node.init)
        ) {
          check(node.id, node.id.name);
        }
      },
    };
  },
};

export default {
  meta: { name: 'jobtracker' },
  rules: { 'boolean-prefix': booleanPrefix },
};
