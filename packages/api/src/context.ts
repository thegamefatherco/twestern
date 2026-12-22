import type { Session } from "@western/auth";

export interface Context {
  session: Session | null;
}
