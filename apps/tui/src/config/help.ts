import { MAX_CONNECTIONS } from "@western/relay/limits";

import { DEFAULT_HOST, DEFAULT_PORT } from "./options.ts";

export const HELP = `Runs a relay for the fort teams of Western.

Usage
  western-relay            asks what it needs to know, then runs the relay
  western-relay health     says whether a relay is running on this computer

How your team reaches the relay
  --local                  only from this computer
  --tunnel                 through a free Cloudflare tunnel; needs cloudflared
  --domain <domain>        through your own domain and proxy

Options
  --port <port>            ${DEFAULT_PORT} if you leave it out
  --host <address>         the network address to listen on; ${DEFAULT_HOST} if you leave it out
  --max-connections <n>    ${MAX_CONNECTIONS} if you leave it out, which is also the most
  --no-tui                 plain text instead of the dashboard
  -v, --version
  -h, --help

Each option also has a variable, such as RELAY_PORT or RELAY_TUNNEL=true.

More: https://thegamefatherco.github.io/twestern/docs/developers/self-hosting
`;
