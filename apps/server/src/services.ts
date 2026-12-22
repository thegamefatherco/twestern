import { createAuth } from "@western/auth";

import { ENV } from "./env.server";

export const auth = createAuth(ENV);
