import { createAuth } from "@tw-bettervstack/auth";

import { ENV } from "./env.server";

export const auth = createAuth(ENV);
