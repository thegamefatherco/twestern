import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import tanstack from "ultracite/oxlint/tanstack";

export default defineConfig({
  categories: {
    pedantic: "allow",
    perf: "allow",
  },
  extends: [core, react, tanstack],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "**/turbo/generators/templates/**",
    "fixtures/**/*.js",
    ".agents/**",
    ".claude/**",
    ".grok/**",
    ".zed/**",
  ],
  rules: {
    complexity: ["warn", { max: 40 }],
    eqeqeq: ["warn", "smart"],
    "func-style": ["off"],
    "jsdoc/check-tag-names": [
      "error",
      {
        definedTags: ["remarks"],
      },
    ],
    "jsx-a11y/click-events-have-key-events": "off",
    "jsx-a11y/label-has-associated-control": ["warn"],
    "jsx-a11y/no-noninteractive-element-interactions": "off",
    "jsx-a11y/prefer-tag-over-role": "off",
    "max-classes-per-file": ["warn", { max: 10 }],
    "no-await-in-loop": "off",
    "no-nested-ternary": "off",
    "no-plusplus": "off",
    "no-use-before-define": ["off"],
    "node/callback-return": "off",
    "prefer-destructuring": ["warn"],
    "prefer-named-capture-group": "off",
    "promise/prefer-await-to-callbacks": "off",
    "promise/prefer-await-to-then": "off",
    "react/function-component-definition": "off",
    "react/no-react-children": "off",
    "react/rule-suppression": "off",
    "require-await": "off",
    "require-unicode-regexp": "off",
    "sort-keys": "off",
    "sort-imports": "off",
    "unicorn/filename-case": "off",
    "unicorn/no-await-expression-member": "off",
    "unicorn/prefer-export-from": "off",
    "unicorn/import-style": "off",
    "jsx-a11y/anchor-is-valid": "off",
    "react/no-unstable-nested-components": "off",
    "class-methods-use-this": "off",
    "react/exhaustive-deps": ["warn"],
    "no-redeclare": "off",
    "typescript/no-empty-interface": "off",
    "no-shadow": ["warn"],
    "jsx-a11y/no-static-element-interactions": "off",
  },
  settings: {
    "jsx-a11y": {
      components: {
        Link: "a",
      },
      polymorphicPropName: "as",
    },
  },
});
