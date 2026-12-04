declare namespace Cloudflare {
  interface Env {
    AUTH_BASE_URL: string;
    ADMIN_ORIGIN: string;
  }
}

interface Env extends Cloudflare.Env {}

declare module "cloudflare:workers" {
  export const env: Env;
}
