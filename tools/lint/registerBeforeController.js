// An oxlint JS plugin rule (ESLint rule format) enforcing docs/ui-behaviour.md,
// "focus moves to the first invalid field". React Hook Form focuses fields in
// the order they registered: `register(…)` registers while the component
// renders, a <Controller> only when it renders itself, after that. So a
// `register(…)` below a <Controller> in the same component is focused first.

export const registerBeforeController = {
  meta: {
    type: 'problem',
    docs: { description: 'No register(…) below a <Controller>' },
    messages: {
      registeredTooEarly:
        'This field registers before the <Controller> above it, so a failed validation focuses it first. Put it in a <Controller> too, or in a component of its own (docs/ui-behaviour.md, "focus moves to the first invalid field").',
    },
    schema: [],
  },
  create(context) {
    // A callback inside a component, such as a `.map`'s, belongs to it, so only
    // an outermost function starts afresh.
    let depth = 0;
    let hasController = false;

    function enterFunction() {
      if (depth === 0) {
        hasController = false;
      }
      depth += 1;
    }

    function leaveFunction() {
      depth -= 1;
    }

    return {
      FunctionDeclaration: enterFunction,
      'FunctionDeclaration:exit': leaveFunction,
      FunctionExpression: enterFunction,
      'FunctionExpression:exit': leaveFunction,
      ArrowFunctionExpression: enterFunction,
      'ArrowFunctionExpression:exit': leaveFunction,
      JSXOpeningElement(node) {
        if (node.name.name === 'Controller') {
          hasController = true;
        }
      },
      CallExpression(node) {
        if (isRegister(node.callee) && hasController) {
          context.report({ node, messageId: 'registeredTooEarly' });
        }
      },
    };
  },
};

// `register(…)` or `form.register(…)`.
function isRegister(callee) {
  const name =
    callee.type === 'MemberExpression' ? callee.property.name : callee.name;
  return name === 'register';
}
