/**
 * Seeds the catalogue from `seed/products.json`.
 *
 *     npm run seed            # inside server/
 *
 * Idempotent: each product is upserted by id and its images are replaced, so
 * running it twice leaves the same eight rows rather than sixteen.
 *
 * Pass --reset to empty both tables first (useful after an import you want to
 * undo):
 *
 *     node seed.js --reset
 *
 * `seedFromFile()` is exported so import-csv.js can hand its freshly written
 * products.json to exactly this code path instead of growing a second copy of
 * it.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {SERVER_DIR, openDatabase} from './db.js';
import {upsertProduct} from './write.js';

/** The file both `npm run seed` and the CSV importer read. */
export const SEED_PATH = path.join(SERVER_DIR, 'seed', 'products.json');

/**
 * Writes `products` into SQLite and returns the resulting table counts.
 *
 * @param {object[]} products Rows in the seed shape (snake_case columns plus
 *                            `images: string[]` of site-relative paths).
 * @param {{reset?: boolean}} [options] `reset` empties both tables first.
 */
export function seedProducts(products, {reset = false} = {}) {
    const db = openDatabase();

    try {
        if (reset) {
            // product_images goes first even with ON DELETE CASCADE, so the
            // log below is honest about what was removed.
            db.prepare('DELETE FROM product_images').run();
            db.prepare('DELETE FROM products').run();
            console.log('[seed] cleared products + product_images');
        }

        const writeAll = db.transaction((rows) => {
            for (const row of rows) upsertProduct(db, row);
        });

        writeAll(products);

        const {count} = db.prepare('SELECT COUNT(*) AS count FROM products').get();
        const {images} = db.prepare('SELECT COUNT(*) AS images FROM product_images').get();
        console.log(
            `[seed] wrote ${products.length} products — table now holds ${count} (${images} images)`,
        );

        return {count, images};
    } finally {
        db.close();
    }
}

/** Reads `seed/products.json` and seeds from it. */
export function seedFromFile(options) {
    return seedProducts(JSON.parse(fs.readFileSync(SEED_PATH, 'utf8')), options);
}

// Only seed when run directly — importing this module must not touch the
// database.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    seedFromFile({reset: process.argv.includes('--reset')});
}
