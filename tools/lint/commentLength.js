// CODING_STANDARDS.md, "Comments are a necessary evil": a comment is one or
// two lines. Line comments on consecutive lines count as one comment.

const MAX_COMMENT_LINES = 2;

export const commentLength = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Comments are one or two lines' },
    messages: {
      tooLong:
        'This comment is {{lines}} lines. Cut it to {{max}}, or rename something instead (CODING_STANDARDS.md, "Comments").',
    },
    schema: [],
  },
  create(context) {
    return {
      'Program:exit'() {
        const blocks = [];
        for (const comment of context.sourceCode.getAllComments()) {
          const previous = blocks.at(-1);
          const isContinuation =
            comment.type === 'Line' &&
            previous?.type === 'Line' &&
            comment.loc.start.line === previous.loc.end.line + 1 &&
            comment.loc.start.column === previous.loc.start.column;
          if (isContinuation) {
            previous.loc = { start: previous.loc.start, end: comment.loc.end };
          } else {
            blocks.push({ type: comment.type, loc: comment.loc });
          }
        }
        for (const block of blocks) {
          const lines = block.loc.end.line - block.loc.start.line + 1;
          if (lines > MAX_COMMENT_LINES) {
            context.report({
              loc: block.loc,
              messageId: 'tooLong',
              data: { lines, max: MAX_COMMENT_LINES },
            });
          }
        }
      },
    };
  },
};
