export default {
  '{apps,packages}/**/*.{ts,tsx,js,mjs,cjs,mts,cts,jsx}': [
    'prettier --write',
    'eslint',
  ],
  'apps/web/src/**/*.css': ['prettier --write', 'stylelint'],
  '{apps,packages}/**/*.json': 'prettier --write',
  './*.json': 'prettier --write',
  './*.{js,mjs,cjs}': ['prettier --write', 'eslint'],
  'scripts/**/*.{js,mjs,cjs}': ['prettier --write', 'eslint'],
  '.github/workflows/*.{yml,yaml}': 'prettier --write',
};
