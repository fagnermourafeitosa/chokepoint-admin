import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The development server address comes from the environment (Admin 038):
// .env.local, or the process environment, which wins. The browser uses the
// Admin only through the local Envoy, at ADMIN_PUBLIC_ORIGIN, which also routes
// /api/v1/ to the backend: there is no Vite proxy (Backend 072, decision 1).
// Vite accepts that host, and its reload WebSocket goes through Envoy on 443.
const SERVER_VARIABLES = ['ADMIN_DEV_HOST', 'ADMIN_DEV_PORT', 'ADMIN_PUBLIC_ORIGIN'] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Admin 073: the Umami tracker, written into index.html by a production build when both
// VITE_UMAMI_URL and VITE_UMAMI_WEBSITE_ID are set (the production and local Terraform roots pass
// them; Backend 127, Solution item 8). A value that is set and is not an https origin with no path,
// or not a UUID, fails the build, so a wrong value never ships a broken tag. The tag sends page
// views only: Do Not Track is respected, and the query string (the sign-in code and state, the
// environment) and the fragment never leave the page (Backend 127, decision 8). The path of an
// invitation carries its token: public/umami-before-send.js, loaded first and named in
// data-before-send, sends /invite/[token] instead (Admin 074; Backend 129, acceptance criterion 3).
function umamiTracker(env: Record<string, string>): Plugin | undefined {
  const url = env.VITE_UMAMI_URL ?? '';
  const websiteId = env.VITE_UMAMI_WEBSITE_ID ?? '';
  if (url && new URL(url).origin !== url) throw new Error(`VITE_UMAMI_URL must be an origin with no path, got ${url}.`);
  if (url && !url.startsWith('https://')) throw new Error(`VITE_UMAMI_URL must use https, got ${url}.`);
  if (websiteId && !UUID.test(websiteId)) throw new Error('VITE_UMAMI_WEBSITE_ID must be a UUID.');
  if (!url || !websiteId) return undefined;
  return {
    name: 'umami-tracker',
    transformIndexHtml: () => [{
      tag: 'script',
      injectTo: 'head',
      attrs: { defer: true, src: '/umami-before-send.js' },
    }, {
      tag: 'script',
      injectTo: 'head',
      attrs: {
        defer: true,
        src: `${url}/script.js`,
        'data-website-id': websiteId,
        'data-do-not-track': 'true',
        'data-exclude-search': 'true',
        'data-exclude-hash': 'true',
        'data-before-send': 'umamiBeforeSend',
      },
    }],
  };
}

export default defineConfig(({ command, mode }) => {
  if (command !== 'serve') {
    const tracker = umamiTracker(loadEnv(mode, process.cwd(), 'VITE_UMAMI_'));
    return { plugins: tracker ? [react(), tracker] : [react()] };
  }
  const env = loadEnv(mode, process.cwd(), '');
  for (const name of SERVER_VARIABLES) {
    if (!env[name]) throw new Error(`${name} is required (see .env.example).`);
  }
  const publicOrigin = new URL(env.ADMIN_PUBLIC_ORIGIN);
  return {
    plugins: [react()],
    server: {
      host: env.ADMIN_DEV_HOST,
      port: Number(env.ADMIN_DEV_PORT),
      strictPort: true,
      allowedHosts: [publicOrigin.hostname],
      hmr: { protocol: 'wss', host: publicOrigin.hostname, clientPort: 443 },
    },
  };
});
