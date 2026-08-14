/**
 * Where the catalogue is read from.
 *
 * In development that is the Express server in server/, proxied to
 * localhost:3001 by Vite (see vite.config.js) so the browser stays on one
 * origin. In production there is no server: the deployment is a static Vite
 * build, and `scripts/build-api.mjs` has already written the same two payloads
 * into public/api/ at build time.
 *
 * The two are kept deliberately identical in shape — the build script pipes
 * the seed rows through server/shape.js, the same module the API uses — so
 * nothing downstream of these fetches needs to know which one it got.
 *
 * The catalogue is only rebuilt when the CSV import runs, so a stale
 * production copy is a redeploy away, never a runtime failure.
 */
export const API = import.meta.env.PROD
    ? {products: '/api/products.json', siteSettings: '/api/site-settings.json'}
    : {products: '/api/products', siteSettings: '/api/site-settings'};
