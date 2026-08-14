/**
 * Giftyra's local catalogue API.
 *
 *   GET /api/products       → the shaped catalogue (see shape.js)
 *   GET /api/site-settings  → {heroBackground} — imagery that belongs to the
 *                             site rather than to any one product
 *   GET /api/health         → {ok, products} — handy for "is it up?" checks
 *
 * Runs on port 3001; Vite proxies /api here in development (see
 * site/vite.config.js), so the browser only ever talks to its own origin.
 */

import express from 'express';

// db.js loads .env as a side effect, so PORT below is already populated.
import {DB_PATH, openDatabase} from './db.js';
import {shapeProduct} from './shape.js';

const PORT = Number(process.env.PORT) || 3001;

const db = openDatabase();

// Prepared once — this endpoint is hit on every page load.
const selectProducts = db.prepare(`
    SELECT * FROM products
    ORDER BY featured DESC, name COLLATE NOCASE ASC
`);
const selectImages = db.prepare(`
    SELECT product_id, url FROM product_images
    ORDER BY product_id, position ASC
`);

/**
 * The hero backdrop: the first background in the source table's own order.
 *
 * Deliberately a query rather than a scan of /api/products — most rows leave
 * Background empty, and the client should not have to walk the whole
 * catalogue to find the one row that fills it. `position` is the export's row
 * order, so this answers "the first row that carries one" no matter how the
 * catalogue happens to be sorted for display.
 */
const selectHeroBackground = db.prepare(`
    SELECT background_image FROM products
    WHERE background_image IS NOT NULL AND TRIM(background_image) <> ''
    ORDER BY position ASC, name COLLATE NOCASE ASC
    LIMIT 1
`);

/** Every product, each with its images in position order. */
function loadProducts() {
    // One query for the images rather than one per product, then grouped in
    // memory — the catalogue is small, but N+1 for no reason is still N+1.
    const imagesByProduct = new Map();
    for (const {product_id: id, url} of selectImages.all()) {
        if (!imagesByProduct.has(id)) imagesByProduct.set(id, []);
        imagesByProduct.get(id).push(url);
    }

    return selectProducts
        .all()
        .map((row) => shapeProduct(row, imagesByProduct.get(row.id) || []))
        // A row with no name is an empty record, not a product.
        .filter((p) => p.name);
}

const app = express();

app.get('/api/products', (req, res) => {
    try {
        res.json(loadProducts());
    } catch (err) {
        console.error('[giftyra-api] /api/products failed:', err);
        res.status(500).json({error: 'Could not read the catalogue.'});
    }
});

app.get('/api/site-settings', (req, res) => {
    try {
        // No row with a background is a normal state, not an error — the site
        // falls back to its gradient treatment.
        res.json({heroBackground: selectHeroBackground.get()?.background_image ?? null});
    } catch (err) {
        console.error('[giftyra-api] /api/site-settings failed:', err);
        res.status(500).json({error: 'Could not read the site settings.'});
    }
});

app.get('/api/health', (req, res) => {
    try {
        const {count} = db.prepare('SELECT COUNT(*) AS count FROM products').get();
        res.json({ok: true, products: count});
    } catch (err) {
        res.status(500).json({ok: false, error: String(err.message || err)});
    }
});

app.listen(PORT, () => {
    console.log(`[giftyra-api] listening on http://localhost:${PORT}`);
    console.log(`[giftyra-api] database: ${DB_PATH}`);
});
