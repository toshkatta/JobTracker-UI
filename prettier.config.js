/** @type {import('prettier').Config} */
export default {
  singleQuote: true,
  plugins: ['@ianvs/prettier-plugin-sort-imports'],
  importOrder: [
    '<BUILTIN_MODULES>',
    '',
    '<THIRD_PARTY_MODULES>',
    '',
    // Stylesheets are excluded here so they reach the last group.
    '^@/(?!.*\\.css$)',
    '',
    '^[.](?!.*\\.css$)',
    '',
    '\\.css$',
  ],
};
