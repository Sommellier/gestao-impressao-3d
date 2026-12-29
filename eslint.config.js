import ts from "typescript-eslint";
export default [
  { ignores: [".build/**", "dist/**", "data/**", "public/**"] },
  {
    files: ["**/*.{ts,tsx,mjs,cjs}"],
    languageOptions: { parser: ts.parser },
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "no-debugger": "error",
      "no-unsafe-finally": "error",
      "no-constant-binary-expression": "error",
    },
  },
];
