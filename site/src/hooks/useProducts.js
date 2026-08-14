import {useCallback, useEffect, useState} from 'react';

import {API} from '../config/api';

/**
 * Loads the catalogue from the local API server (server/, port 3001).
 *
 * The endpoint already returns products in the exact shape the components
 * expect — id, name, price, compareAtPrice, discountPercent, images[], image,
 * stock, stockStatus, inStock and the rest — so there is nothing to normalise
 * here. That work now lives in server/shape.js.
 *
 * In development Vite proxies /api to http://localhost:3001 (see
 * vite.config.js), so this is a same-origin request: no credentials, no CORS,
 * no API keys in the bundle.
 *
 * Returns `{products, loading, error, refetch}`. There is no sample-data
 * fallback: if the fetch fails the UI reports the failure rather than quietly
 * showing invented products.
 */
export function useProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const res = await fetch(API.products);
            if (!res.ok) {
                throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
            }

            const data = await res.json();
            if (!Array.isArray(data)) throw new Error('API did not return a list of products.');

            setProducts(data);
        } catch (err) {
            // A refused connection surfaces as a bare "Failed to fetch", which
            // tells the shop owner nothing. Say what is actually wrong.
            const message =
                err instanceof TypeError
                    ? import.meta.env.PROD
                        ? "Couldn't load the catalogue. Try a refresh."
                        : "Couldn't reach the API server on http://localhost:3001."
                    : err.message || String(err);

            console.error('[Giftyra] catalogue fetch failed:', err);
            setError(message);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    return {products, loading, error, refetch: load};
}
