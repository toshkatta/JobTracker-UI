// CODING_STANDARDS.md, "Entry points first (the stepdown rule)": a top-level
// helper function sits below the first code that uses it. Only modules that
// export something are checked, so test files keep their helpers on top.

export const stepdown = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Helpers sit below their first caller' },
    messages: {
      helperAboveCaller:
        '"{{name}}" is defined above its first use. Move it below (CODING_STANDARDS.md, "Entry points first").',
    },
    schema: [],
  },
  create(context) {
    const helpers = new Map();
    const firstUses = new Map();

    function recordUse(node) {
      const helper = helpers.get(node.name);
      if (helper === undefined || node === helper.id) {
        return;
      }
      const [start] = node.range;
      const [helperStart, helperEnd] = helper.range;
      // A helper calling itself doesn't count as its first caller.
      if (start >= helperStart && start <= helperEnd) {
        return;
      }
      if (!firstUses.has(node.name) || start < firstUses.get(node.name)) {
        firstUses.set(node.name, start);
      }
    }

    return {
      Program(program) {
        const hasExport = program.body.some((statement) =>
          statement.type.startsWith('Export'),
        );
        if (!hasExport) {
          return;
        }
        for (const statement of program.body) {
          if (statement.type === 'FunctionDeclaration' && statement.id) {
            helpers.set(statement.id.name, statement);
          }
        }
      },
      Identifier: recordUse,
      JSXIdentifier: recordUse,
      'Program:exit'() {
        for (const [name, helper] of helpers) {
          const firstUse = firstUses.get(name);
          if (firstUse !== undefined && firstUse > helper.range[0]) {
            context.report({
              node: helper.id,
              messageId: 'helperAboveCaller',
              data: { name },
            });
          }
        }
      },
    };
  },
};
