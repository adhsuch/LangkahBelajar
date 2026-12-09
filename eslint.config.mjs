import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "apps/integration/api/**", "docs/vendor/**", "docs/screenshots/**", "**/.expo/**", "**/node_modules/**", ".dev-db/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ["**/*.cjs"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  {
    files: ["apps/mobile/**/*.js"],
    languageOptions: {
      globals: { fetch: "readonly", AbortController: "readonly", setTimeout: "readonly", clearTimeout: "readonly", console: "readonly", global: "readonly", jest: "readonly", describe: "readonly", it: "readonly", test: "readonly", expect: "readonly", beforeEach: "readonly", afterEach: "readonly", require: "readonly", module: "readonly" },
    },
  },
  {
    files: ["**/*.mjs", "**/*.cjs", "apps/web/public/**/*.js"],
    languageOptions: {
      globals: { require: "readonly", module: "readonly", __dirname: "readonly", process: "readonly", console: "readonly", self: "readonly", caches: "readonly", fetch: "readonly", AbortSignal: "readonly", URL: "readonly", Response: "readonly" },
    },
  },
);
