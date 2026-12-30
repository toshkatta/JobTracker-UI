/** @type {import('stylelint').Config} */
export default {
  // Recess (Bootstrap's order) sorts every property: position, display, the
  // box, the type, the visuals, then motion.
  extends: ['stylelint-config-standard', 'stylelint-config-recess-order'],
  plugins: ['./tools/lint/stylelint/unitAllowedList.js'],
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
    // A closing dialog loses `[open]` at once and still shows while it animates
    // out. Its transition keeps `display` until the end, but not these.
    'rule-selector-property-disallowed-list': [
      {
        '/\\[open\\]/': [
          '/^(flex|grid|align|justify|place|gap|row-gap|column-gap)/',
        ],
      },
      {
        message:
          'Set flex and grid properties without [open]; only `display` belongs with it',
      },
    ],
    // CSS Modules' `composes` reuses another module's class.
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],
    // CSS Modules' `global()` names keyframes base.css shares with every module.
    'declaration-property-value-no-unknown': [
      true,
      { ignoreProperties: { 'animation-name': '/^global\\(/' } },
    ],
    // CSS Modules' `:global` reaches a library's own classes, such as the date
    // picker's.
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['global'] },
    ],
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
