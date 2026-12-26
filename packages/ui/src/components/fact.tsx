import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

/** One labeled value. Goes in a `<dl>`. */
export const Fact = ({
  children,
  label,
  valueClassName,
}: {
  children: ReactNode;
  label: string;
  valueClassName?: string;
}) => (
  <div className="flex min-w-0 flex-col">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className={cn("text-sm font-medium tabular-nums", valueClassName)}>
      {children}
    </dd>
  </div>
);
