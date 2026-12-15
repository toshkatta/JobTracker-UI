// CODING_STANDARDS.md, "Libraries": in src/, a package is imported only if
// the app uses it directly, by the module that wraps it, or, for test tools,
// by tests. Any other package fails until .oxlintrc.json places it.
import { relative, sep } from 'node:path';

const TEST_FILE = /\.test\.tsx?$/;

export const wrappedLibraries = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Wrapped libraries are imported only by their wrapper',
    },
    messages: {
      unplaced:
        '"{{name}}" is neither used directly nor wrapped. Wrap it in one module, or list it in .oxlintrc.json (CODING_STANDARDS.md, "Libraries").',
      outsideWrapper:
        '"{{name}}" is wrapped: use {{wrappers}} instead (CODING_STANDARDS.md, "Libraries").',
      outsideTests: '"{{name}}" is a test tool, for tests only.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          direct: { type: 'array', items: { type: 'string' } },
          wrapped: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
          },
          testTools: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const {
      direct = [],
      wrapped = {},
      testTools = [],
    } = context.options[0] ?? {};
    const path = relative(process.cwd(), context.filename).split(sep).join('/');
    const isTest = TEST_FILE.test(path) || path.startsWith('src/test/');

    function check(source) {
      const name = packageOf(source?.value);
      if (name === undefined || direct.includes(name)) {
        return;
      }
      if (testTools.includes(name)) {
        if (!isTest) {
          context.report({
            node: source,
            messageId: 'outsideTests',
            data: { name },
          });
        }
        return;
      }
      const wrappers = wrapped[name];
      if (wrappers === undefined) {
        context.report({ node: source, messageId: 'unplaced', data: { name } });
        return;
      }
      if (!wrappers.includes(path)) {
        context.report({
          node: source,
          messageId: 'outsideWrapper',
          data: { name, wrappers: wrappers.join(' or ') },
        });
      }
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
    };
  },
};

// The package a specifier names: `@scope/name` or `name`, without a subpath.
// Undefined for the app's own modules.
function packageOf(specifier) {
  if (
    typeof specifier !== 'string' ||
    specifier.startsWith('.') ||
    specifier.startsWith('@/')
  ) {
    return undefined;
  }
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}
