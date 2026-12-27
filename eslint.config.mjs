import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sideEffectPattern = '^\\u0000';
const builtinPattern = '^(node|bun):';
const externalPattern = '^@?\\w';
const workspacePattern = '^@dinowiki/';
const aliasPattern = '^@/';
const relativePattern = '^\\.';

const importSorting = {
  plugins: { 'simple-import-sort': simpleImportSort },
  rules: {
    'simple-import-sort/imports': [
      'error',
      {
        groups: [
          [sideEffectPattern],
          [builtinPattern],
          [externalPattern],
          [workspacePattern],
          [aliasPattern],
          [relativePattern],
        ],
      },
    ],
  },
};

const commonRules = {
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'no-var': 'error',
  'prefer-const': 'error',
  'no-duplicate-imports': 'error',
};

export default defineConfig([
  globalIgnores(['**/.next/**', '**/out/**', '**/build/**', '**/next-env.d.ts']),
  {
    files: [
      '*.{js,cjs,mjs}',
      'scripts/**/*.{js,cjs,mjs}',
      '{apps,packages}/*/*.config.{js,cjs,mjs}',
    ],
    extends: [js.configs.recommended, importSorting],
    languageOptions: { globals: globals.nodeBuiltin },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      ...commonRules,
      'func-style': ['error', 'declaration'],
      'no-nested-ternary': 'error',
      'no-restricted-syntax': [
        'error',
        'ExportAllDeclaration',
        {
          selector: 'Literal[regex]:not(VariableDeclarator > Literal)',
          message: 'Declare the regular expression in a named variable describing its purpose.',
        },
      ],
      'no-unused-vars': ['error', { args: 'all', argsIgnorePattern: '^_' }],
    },
  },
  { files: ['**/*.cjs'], languageOptions: { globals: globals.node } },
  {
    files: ['apps/web/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    extends: [nextVitals, nextTs],
    settings: { next: { rootDir: 'apps/web/' } },
  },
  {
    files: ['apps/api/**/*.{ts,mts,cts}', 'packages/**/*.{ts,mts,cts}'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['apps/**/*.{ts,tsx,mts,cts}', 'packages/**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      ...commonRules,
      'no-restricted-syntax': ['error', 'TSEnumDeclaration', 'ExportAllDeclaration'],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: true }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-floating-promises': ['warn', { ignoreVoid: true }],
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: {
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/consistent-type-imports': 'warn',
    },
  },
  {
    files: ['{apps,packages}/**/*.{ts,tsx,mts,cts}', 'apps/web/e2e/local-fetch.mjs'],
    extends: [importSorting],
  },
  prettier,
]);
