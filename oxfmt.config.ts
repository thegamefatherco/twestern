import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "**/turbo/generators/templates/**",
    "fixtures/**/*.js",
    "fixtures/**/*.json",
    ".agents/**",
    ".claude/**",
    ".grok/**",
    ".zed/**",
  ],
  sortTailwindcss: true,
  sortImports: true,
});
