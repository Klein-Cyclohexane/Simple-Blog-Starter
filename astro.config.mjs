import { defineConfig } from 'astro/config';
import { settings } from './src/lib/content.mjs';
import { localEditor } from './editor/server.mjs';

const address = new URL(process.env.SITE_URL || settings().url);
if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password ||
    address.search || address.hash || !/^\/[\w./-]*$/.test(address.pathname)) {
  throw new Error('Set a public site URL with an optional project path.');
}
export default defineConfig({
  output: 'static',
  site: address.origin,
  base: process.argv.includes('dev') ? '/' : address.pathname,
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  integrations: [localEditor()],
});
