import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Fetch-on-mount effects call setState through async loaders; this rule
      // targets synchronous derived-state effects and is too strict for data fetching.
      'react-hooks/set-state-in-effect': 'off',
      // AuthContext intentionally exports both the provider and the useAuth hook.
      'react-refresh/only-export-components': 'off',
    },
  },
])
