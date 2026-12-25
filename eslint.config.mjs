import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'out/**',
      'next-env.d.ts',
      'playwright-report/**',
      'test-results/**'
    ]
  },
  ...nextVitals,
  ...nextTypescript,
  {
    // Plain Node scripts in CommonJS, where require() is the module syntax.
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' }
  }
];

export default config;
