// Box-model properties in the order the box is built, from the outside in:
// margin, then border, then padding. Other properties may sit anywhere.
import stylelint from 'stylelint';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'jobtracker/box-model-order';
const messages = ruleMessages(ruleName, {
  expected: (property, laterProperty) =>
    `Expected "${property}" before "${laterProperty}": the box model, from the outside in`,
});

// Each layer's properties, outermost first; border-radius shapes the border.
// border-collapse and border-spacing lay out a table, so they are no layer.
const LAYERS = [
  /^margin(-|$)/,
  /^border(?!-(collapse|spacing)$)(-|$)/,
  /^padding(-|$)/,
];

function rule(isEnabled) {
  return (root, result) => {
    const isValid = validateOptions(result, ruleName, { actual: isEnabled });
    if (!isValid || !isEnabled) return;

    root.walkRules((ruleNode) => {
      let innermost;
      ruleNode.each((node) => {
        if (node.type !== 'decl') return;
        const layer = getLayer(node.prop);
        if (layer === undefined) return;
        if (innermost !== undefined && layer < innermost.layer) {
          report({
            ruleName,
            result,
            node,
            message: messages.expected(node.prop, innermost.prop),
            word: node.prop,
          });
          return;
        }
        innermost = { layer, prop: node.prop };
      });
    });
  };
}

function getLayer(property) {
  const layer = LAYERS.findIndex((pattern) =>
    pattern.test(property.toLowerCase()),
  );
  return layer === -1 ? undefined : layer;
}

rule.ruleName = ruleName;
rule.messages = messages;

export default createPlugin(ruleName, rule);
