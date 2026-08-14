import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        open: true,
        proxy: {
            // The catalogue API lives in ../server on port 3001. Proxying it
            // keeps the browser on a single origin: no CORS, and useProducts
            // can just fetch('/api/products').
            '/api': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
        },
    },
    preview: {
        // The preview server inherits `server.proxy` unless it is given its
        // own. Left inherited, `npm run preview` would forward /api to the
        // Express server and hide the baked JSON — that is, it would preview
        // something other than what Vercel will serve. Empty means "serve the
        // files in dist/", which is what production does.
        proxy: {},
    },
});
