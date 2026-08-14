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
});
