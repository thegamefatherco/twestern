import fumadocs from "@fumadocs/astro";
import tailwindcss from "@tailwindcss/vite";
// @ts-check
import { defineConfig } from "astro/config";

// Some components of Fumadocs import CSS, which Node can't load, so Vite has to.
const bundleFumadocs = { resolve: { noExternal: ["fumadocs-ui"] } };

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
    // `astro dev` renders in `ssr`, and `astro build` in `prerender`.
    environments: {
      prerender: bundleFumadocs,
      ssr: bundleFumadocs,
    },
  },
});
