/**
 * Bakes the catalogue into static JSON for the Vercel build.
 *
 *     node scripts/build-api.mjs        # runs automatically from `npm run build`
 *
 * The shop is 16 read-only products that only change when the CSV import is
 * re-run, so production needs no database and no serverless function — just
 * two files that Vite copies out of public/:
 *
 *     public/api/products.json       ← what GET /api/products returns
 *     public/api/site-settings.json  ← what GET /api/site-settings returns
 *
 * Both are generated from server/seed/products.json THROUGH server/shape.js —
 * the same module the Express API uses. That is the point: a hand-rolled copy
 * of the shaping here would drift from the live API the first time either
 * side changed, and the bug would only ever show up in production.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {shapeProduct} from '../../server/shape.js';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.resolve(SCRIPT_DIR, '..');
const SEED_PATH = path.resolve(SITE_DIR, '..', 'server', 'seed', 'products.json');
const OUT_DIR = path.join(SITE_DIR, 'public', 'api');

/**
 * SQLite's `COLLATE NOCASE` folds A–Z only and then compares code points, so
 * lowercasing and comparing directly matches it more closely than
 * `localeCompare`, which reorders punctuation. The names here are bracket-heavy
 * ("White [ scrunchie + earing + clutcher ]"), which is exactly where the two
 * disagree — and a mismatch would mean the grid ordered differently in
 * production than in dev.
 */
function nocase(a, b) {
    const x = String(a || '').toLowerCase();
    const y = String(b || '').toLowerCase();
    if (x < y) return -1;
    if (x > y) return 1;
    return 0;
}

function main() {
    if (!fs.existsSync(SEED_PATH)) {
        throw new Error(
            `no catalogue at ${SEED_PATH}\n` +
                'On Vercel this means the build could not see server/ — with Root Directory\n' +
                'set to "site", turn ON "Include source files outside of the Root Directory".',
        );
    }

    const rows = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));

    // Mirrors `ORDER BY featured DESC, name COLLATE NOCASE ASC` in server/index.js.
    const products = rows
        .slice()
        .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || nocase(a.name, b.name))
        .map((row) => shapeProduct(row, row.images || []))
        .filter((p) => p.name);

    // Mirrors the hero-background query: first non-empty background in table
    // order, or null.
    const heroBackground =
        rows
            .filter((row) => String(row.background_image || '').trim())
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || nocase(a.name, b.name))[0]
            ?.background_image ?? null;

    fs.mkdirSync(OUT_DIR, {recursive: true});
    fs.writeFileSync(path.join(OUT_DIR, 'products.json'), `${JSON.stringify(products)}\n`);
    fs.writeFileSync(
        path.join(OUT_DIR, 'site-settings.json'),
        `${JSON.stringify({heroBackground})}\n`,
    );

    const images = products.reduce((total, p) => total + p.images.length, 0);
    console.log(
        `[build-api] public/api/products.json — ${products.length} products, ${images} images`,
    );
    console.log(`[build-api] public/api/site-settings.json — heroBackground: ${heroBackground}`);
}

main();
