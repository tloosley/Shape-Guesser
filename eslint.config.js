import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'docs', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    ...reactHooks.configs.flat['recommended-latest'],
  },
  { rules: { '@typescript-eslint/no-non-null-assertion': 'off' } },
  {
    // Game logic stays pure: no React, no browser, no clock and no unseeded randomness.
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator', 'fetch'],
      'no-restricted-imports': ['error', { patterns: ['react*', '../state/*', '../ui/*'] }],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Pass in an Rng.' },
        { object: 'Date', property: 'now', message: 'Pass in the time.' },
      ],
    },
  },
);
