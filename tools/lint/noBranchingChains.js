// CODING_STANDARDS.md, "Lookup objects over branching chains": no `switch`,
// and no `if … else if`. A chain is reported once, at its first `if`.

export const noBranchingChains = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Lookup objects over switch and else-if chains' },
    messages: {
      branchingChain:
        'Use an object keyed by each case, checked with `satisfies Record<Key, …>` (CODING_STANDARDS.md, "Lookup objects over branching chains").',
    },
    schema: [],
  },
  create(context) {
    return {
      SwitchStatement(node) {
        context.report({ node, messageId: 'branchingChain' });
      },
      IfStatement(node) {
        const isInChain =
          node.parent?.type === 'IfStatement' && node.parent.alternate === node;
        if (node.alternate?.type === 'IfStatement' && !isInChain) {
          context.report({ node, messageId: 'branchingChain' });
        }
      },
    };
  },
};
