import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['**/dist', '**/node_modules', '**/.__mf__temp', 'docs', 'harness', '**/database.types.ts'] },
  js.configs.recommended,
  { files: ['**/*.{js,mjs}'], languageOptions: { globals: globals.node } },
  { files: ['**/*.{ts,tsx}'], extends: [...ts.configs.recommendedTypeChecked], languageOptions: { parserOptions: { projectService: true } },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  { files: ['{apps,packages}/*/src/**/*.{ts,tsx}'], extends: [hooks.configs.flat['recommended-latest']],
    rules: {
      'no-console': 'error',
      // RULES R7: words on screen come from a messages file. Brand names are the exception, in constants.
      'no-restricted-syntax': ['error',
        { selector: 'JSXText[value=/[A-Za-z]{2,}/]:not(JSXElement[openingElement.name.name="title"] > JSXText)', message: 'Put this text in messages.ts, in every language (RULES R7).' },
        { selector: 'JSXAttribute[name.name=/^(placeholder|title|aria-label|alt)$/] > Literal[value=/[A-Za-z]{2,}/]', message: 'Put this text in messages.ts, in every language (RULES R7).' }]
    } },
  { files: ['services/api/src/**/*.ts'], rules: { 'no-console': 'error' } },
  { files: ['tests/**', '**/test/**'], rules: { '@typescript-eslint/no-unsafe-assignment': 'off', '@typescript-eslint/no-unsafe-member-access': 'off', '@typescript-eslint/no-unsafe-argument': 'off' } }
)
