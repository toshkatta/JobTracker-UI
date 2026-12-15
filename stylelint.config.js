/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  plugins: [
    './tools/lint/stylelint/unitAllowedList.js',
    './tools/lint/stylelint/boxModelOrder.js',
  ],
  rules: {
    // CSS Module classes are camelCase so components can read them as styles.pageTitle.
    'selector-class-pattern': [
      '^[a-z][a-zA-Z0-9]*$',
      { message: 'Expected class name to be camelCase' },
    ],
    // Colours come from the token stylesheet only.
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'oklch'],
    // Sizes, durations and easing come from the token stylesheet too. The
    // allowed units are layout geometry with no token equivalent: grid
    // fractions, percentages, the full viewport height and rotation angles.
    // A breakpoint is the exception: a media query can't read a custom
    // property, so a width feature may use rem (the design's 640px is 40rem).
    'unit-allowed-list': null,
    'jobtracker/unit-allowed-list': [
      ['fr', '%', 'dvh', 'deg', 'turn'],
      { mediaWidthUnits: ['rem'] },
    ],
    'declaration-property-value-disallowed-list': [
      {
        '/^(transition|animation)/': [
          '/(?<![\\w-])(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)(?![\\w-])/',
          '/cubic-bezier\\(|steps\\(/',
        ],
      },
      { message: 'Use an easing token such as var(--ease-out)' },
    ],
    // A focus ring shows for the keyboard only, never after a mouse click.
    'selector-pseudo-class-disallowed-list': [
      ['focus'],
      { message: 'Use :focus-visible, so a mouse click shows no focus ring' },
    ],
    // Margin, then border, then padding: the box from the outside in.
    'jobtracker/box-model-order': true,
    // CSS Modules' `composes` reuses another module's class.
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
  },
  overrides: [
    {
      files: ['src/app/styles/tokens.css'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'jobtracker/unit-allowed-list': null,
        'declaration-property-value-disallowed-list': null,
      },
    },
  ],
};
