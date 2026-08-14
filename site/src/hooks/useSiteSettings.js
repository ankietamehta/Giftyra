import {useEffect, useState} from 'react';

import {API} from '../config/api';

/**
 * Loads the site-level imagery from the local API (GET /api/site-settings).
 *
 * Currently just `heroBackground`: the site-relative path to the first
 * Background attachment in the Products table, or null when no row carries
 * one. The server picks it with a query, so the client never walks the
 * catalogue looking for the one row that fills that column — and the hero can
 * paint before /api/products has come back.
 *
 * Failure is deliberately quiet. A missing backdrop is a cosmetic gap, not a
 * broken shop: the hero falls back to its gradient blobs, the catalogue's own
 * error banner already covers "the API is down", and a second red notice
 * saying the same thing would only add noise.
 */
export function useSiteSettings() {
    const [settings, setSettings] = useState({heroBackground: null});

    useEffect(() => {
        // Guards against a state update after the component has gone.
        let live = true;

        (async () => {
            try {
                const res = await fetch(API.siteSettings);
                if (!res.ok) throw new Error(`API ${res.status}`);

                const data = await res.json();
                if (live) setSettings({heroBackground: data?.heroBackground ?? null});
            } catch (err) {
                console.warn('[Giftyra] site settings unavailable:', err);
            }
        })();

        return () => {
            live = false;
        };
    }, []);

    return settings;
}
