import { navigate } from "astro:transitions/client";
import { RootProvider } from "fumadocs-ui/provider/astro";
import type { ComponentProps, ReactNode } from "react";

import SearchDialog from "@/components/search";
import { WebMCP } from "@/components/webmcp";
import { withBase, withoutBase } from "@/lib/shared";

export interface ProviderProps {
  /** `Astro.url.pathname` */
  pathname: string;
  /** `Astro.params` */
  params: Record<string, string | undefined>;
  children?: ReactNode;
}

type LinkProps = ComponentProps<"a"> & { prefetch?: boolean };

const Link = (props: LinkProps) => {
  // Not an attribute of a link: Fumadocs passes it to every one.
  const { href = "", prefetch: _, ...rest } = props;
  return <a href={withBase(href)} {...rest} />;
};

const navigateWithBase = (href: string) => navigate(withBase(href));

/** Adds the site's base path to what Fumadocs links to, and hides it from Fumadocs. */
export function Provider({ pathname, params, children }: ProviderProps) {
  return (
    <RootProvider
      components={{ Link }}
      pathname={withoutBase(pathname)}
      params={params}
      navigate={navigateWithBase}
      search={{ SearchDialog }}
    >
      {children}
      <WebMCP />
    </RootProvider>
  );
}
