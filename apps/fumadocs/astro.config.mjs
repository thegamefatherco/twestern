import fumadocs from "@fumadocs/astro";
import tailwindcss from "@tailwindcss/vite";
// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  // The only place with the site's address. Everything else reads it from here.
  base: "/twestern",
  integrations: [
    fumadocs({
      components: "./src/components/mdx.tsx",
      includeProcessedMarkdown: true,
      remarkStructureOptions: {
        // The search finds a component without content by its source. That says nothing for a picture.
        mdxTypes: (node) =>
          node.type === "mdxJsxFlowElement" &&
          node.name !== "Screenshot" &&
          node.children.length === 0,
      },
    }),
  ],
  site: "https://thegamefatherco.github.io",
  vite: {
    plugins: [tailwindcss()],
    // Some of its components import CSS, which Node can't load.
    environments: {
      prerender: { resolve: { noExternal: ["fumadocs-ui"] } },
    },
  },
});
