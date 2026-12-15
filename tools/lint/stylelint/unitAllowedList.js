// Stylelint's unit-allowed-list, plus an exception it lacks: the units in
// mediaWidthUnits may size a width media feature, as a breakpoint must.
import stylelint from 'stylelint';

const {
  createPlugin,
  utils: { checkAgainstRule, report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'jobtracker/unit-allowed-list';
const BUILT_IN_RULE = 'unit-allowed-list';
const messages = ruleMessages(ruleName, {
  rejected: (unit) => `Disallowed unit "${unit}"`,
});

const MEDIA = /^media$/i;
// One parenthesised feature, such as `(width >= 40rem)`.
const MEDIA_FEATURE = /\(([^()]*)\)/g;
const WIDTH_FEATURE = /(?<![\w-])(?:(?:min|max)-)?width(?![\w-])/i;
const DIMENSION = /(?<![\w.#-])[+-]?(?:\d*\.)?\d+([a-z]+|%)/gi;

function rule(allowedUnits, { mediaWidthUnits = [] } = {}) {
  return async (root, result) => {
    const isValid = validateOptions(
      result,
      ruleName,
      { actual: allowedUnits, possible: [(unit) => typeof unit === 'string'] },
      {
        actual: { mediaWidthUnits },
        possible: { mediaWidthUnits: [(unit) => typeof unit === 'string'] },
      },
    );
    if (!isValid) return;

    await checkDeclarations({ root, result, allowedUnits });
    checkMediaQueries({ root, result, allowedUnits, mediaWidthUnits });
  };
}

// Declarations are left to the built-in rule; media queries are checked below.
async function checkDeclarations({ root, result, allowedUnits }) {
  await checkAgainstRule(
    { ruleName: BUILT_IN_RULE, ruleSettings: [allowedUnits], root },
    (warning) => {
      if (isMediaQuery(warning.node)) return;
      report({
        ruleName,
        result,
        node: warning.node,
        message: warning.text.replace(` (${BUILT_IN_RULE})`, ''),
        start: { line: warning.line, column: warning.column },
        end: { line: warning.endLine, column: warning.endColumn },
      });
    },
  );
}

function checkMediaQueries({ root, result, allowedUnits, mediaWidthUnits }) {
  root.walkAtRules(MEDIA, (atRule) => {
    const paramsIndex =
      1 + atRule.name.length + (atRule.raws.afterName ?? '').length;
    for (const feature of atRule.params.matchAll(MEDIA_FEATURE)) {
      const featureIndex = paramsIndex + feature.index + 1;
      const units = WIDTH_FEATURE.test(feature[1])
        ? [...allowedUnits, ...mediaWidthUnits]
        : allowedUnits;
      for (const dimension of feature[1].matchAll(DIMENSION)) {
        const unit = dimension[1].toLowerCase();
        if (units.includes(unit)) continue;
        const endIndex = featureIndex + dimension.index + dimension[0].length;
        report({
          ruleName,
          result,
          node: atRule,
          message: messages.rejected(unit),
          index: endIndex - unit.length,
          endIndex,
        });
      }
    }
  });
}

function isMediaQuery(node) {
  return node?.type === 'atrule' && MEDIA.test(node.name);
}

rule.ruleName = ruleName;
rule.messages = messages;

export default createPlugin(ruleName, rule);
