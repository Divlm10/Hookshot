// ESLint "flat config". Order matters: later entries override earlier ones.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Generated output is not ours to lint.
  { ignores: ['dist/', 'coverage/'] },

  // ESLint's own recommended rules for JavaScript (unused variables, unreachable code, ...).
  js.configs.recommended,

  // TypeScript-aware versions of those rules, plus TS-specific ones (e.g. no `any` without a reason).
  tseslint.configs.recommended,

  // We run on Node, so globals like `process` exist.
  { languageOptions: { globals: globals.node } },

  // Last: switch off every rule that is about formatting. Prettier owns formatting, ESLint owns bugs.
  prettier,
);
