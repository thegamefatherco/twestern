import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "**/turbo/generators/templates/**",
    "fixtures/**/*.js",
    ".agents/**",
    ".claude/**",
    ".grok/**",
    ".zed/**",
  ],
  sortTailwindcss: true,
  sortImports: true,
});
