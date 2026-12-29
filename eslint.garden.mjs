export default [
  {
    files: ["**/*.{jsx,js,mjs}"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-condition": "error",
      "no-unsafe-finally": "error",
      "no-redeclare": "error",
      "no-dupe-args": "error",
      "no-duplicate-imports": "error",
      "no-async-promise-executor": "error",
      "no-self-assign": "error",
      "no-fallthrough": "error",
    },
  },
];
