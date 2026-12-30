const TUNNEL_ADDRESS = /https:\/\/([a-z\d-]+)\.trycloudflare\.com/gu;

/** cloudflared's own server, which its error messages mention. */
const NOT_A_TUNNEL = "api";

/** The tunnel's domain in what cloudflared wrote so far. */
export const findTunnelDomain = (output: string): string | null => {
  for (const [, name] of output.matchAll(TUNNEL_ADDRESS)) {
    if (name !== undefined && name !== NOT_A_TUNNEL) {
      return `${name}.trycloudflare.com`;
    }
  }
  return null;
};
