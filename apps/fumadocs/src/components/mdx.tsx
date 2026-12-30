import { Card } from "fumadocs-ui/components/card";
import { File, Files, Folder } from "fumadocs-ui/components/files";
import { ImageZoom } from "fumadocs-ui/components/image-zoom";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { DocsBody } from "fumadocs-ui/layouts/docs/page";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";

import { Screenshot } from "@/components/screenshot";
import { withBase } from "@/lib/shared";

const { a: Anchor } = defaultMdxComponents;

// A page's content is an island of its own, so the links of the provider don't reach it.
const PageLink = ({ href, ...props }: ComponentProps<typeof Anchor>) => (
  <Anchor href={href && withBase(href)} {...props} />
);

const PageCard = ({ href, ...props }: ComponentProps<typeof Card>) => (
  <Card href={href && withBase(href)} {...props} />
);

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Card: PageCard,
    File,
    Files,
    Folder,
    Screenshot,
    Step,
    Steps,
    Tab,
    Tabs,
    a: PageLink,
    img: (props) => <ImageZoom {...(props as any)} />,
    ...components,
  } satisfies MDXComponents;
}

// for the Fumadocs integration, `wrapper` gives the content its prose styles
export default getMDXComponents({ wrapper: DocsBody });
