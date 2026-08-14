/**
 * Turns the exported Airtable CSV into the catalogue.
 *
 *     cd server
 *     npm run import:csv               # or: node import-csv.js --dry-run
 *
 * Reads `seed/airtable-export.csv` (the Products table, exported from the
 * Airtable UI), downloads every attachment into site/public/products/ (and
 * every Background attachment into site/public/backgrounds/), writes
 * `seed/products.json`, and hands that file to the existing seeder. There is
 * no Airtable API call anywhere in here — the CSV plus its attachment URLs is
 * the whole input.
 *
 * ── WHY THE IMAGES GET DOWNLOADED ────────────────────────────────────
 * The URLs inside the CSV's Image column are signed and expire a few hours
 * after the export was taken. Storing one would give you a catalogue that
 * renders today and shows broken thumbnails tomorrow, so every attachment is
 * downloaded and the row gets the local path ("/products/<file>") instead.
 *
 * Because they expire, a failed download is fatal rather than a warning: an
 * expired export must be retaken, not silently imported as a catalogue with
 * missing photos. Nothing is written — not products.json, not SQLite — unless
 * every image of every row came down.
 * ─────────────────────────────────────────────────────────────────────
 *
 * Re-runnable: ids and image filenames are derived from the product name, so
 * a second run refreshes rows and overwrites files rather than duplicating
 * either.
 *
 * Flags:
 *   --dry-run     parse and report, download nothing, write nothing
 *   --no-reset    keep rows already in the database (by default the CSV is
 *                 treated as the whole catalogue and both tables are emptied)
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

import {parse} from 'csv-parse/sync';

import {ROOT_DIR, SERVER_DIR} from './db.js';
import {SEED_PATH, seedFromFile} from './seed.js';

const DRY_RUN = process.argv.includes('--dry-run');
const RESET = !process.argv.includes('--no-reset');

const CSV_PATH = path.join(SERVER_DIR, 'seed', 'airtable-export.csv');

/** Where downloaded photos land, and the URL prefixes that map to them. */
const IMAGE_DIR = path.join(ROOT_DIR, 'site', 'public', 'products');
const IMAGE_URL_PREFIX = '/products';

/**
 * Backgrounds live in their own folder rather than beside the product photos:
 * they are page furniture, not catalogue images, and keeping them apart means
 * a `--clean` of one can never take out the other.
 */
const BACKGROUND_DIR = path.join(ROOT_DIR, 'site', 'public', 'backgrounds');
const BACKGROUND_URL_PREFIX = '/backgrounds';

/** CSV header → seed-shape column. */
const COLUMNS = {
    name: 'Name',
    category: 'Category',
    price: 'Price',
    compare_at_price: 'Original Price',
    discount_percent: 'Discount %',
    stock: 'Stock Quantity',
    stock_status: 'Stock Status',
    description: 'Description',
    image: 'Image',
    rating: 'Rating',
    featured: 'Featured',
    background_image: 'Background',
};

// ── Cell coercion ────────────────────────────────────────────────────

/** Trimmed text, or null — never the string "undefined". */
function text(value) {
    if (value === undefined || value === null) return null;
    const s = String(value).trim();
    return s === '' ? null : s;
}

/** A plain number, or null. An empty cell must not become 0. */
function num(value) {
    const s = text(value);
    if (s === null) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

/**
 * A currency cell: "₹1,299.00" → 1299. Also copes with "Rs. 1299", a stray
 * non-breaking space, and a trailing "/-".
 *
 * Returns null for an empty cell, and null (not 0) for anything that has no
 * digits in it at all.
 */
function money(value) {
    const s = text(value);
    if (s === null) return null;

    const digits = s
        .replace(/[₹$€£]/g, '')
        .replace(/\brs\.?\b/gi, '')
        .replace(/[\s  ]/g, '')
        .replace(/,/g, '')
        .replace(/\/-$/, '');

    if (!/\d/.test(digits)) return null;
    const n = Number(digits);
    return Number.isFinite(n) ? n : null;
}

/** Airtable checkboxes export as "checked"; be generous about the rest. */
function bool(value) {
    const s = text(value);
    if (s === null) return false;
    return ['checked', 'true', 'yes', 'y', '1', 'x'].includes(s.toLowerCase());
}

/** "Rose & Sunflower Pot" → "rose-sunflower-pot" */
function slugify(value) {
    return (
        String(value || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) || 'product'
    );
}

// ── The Image column ─────────────────────────────────────────────────

/**
 * Splits an Airtable attachment cell into `{filename, url}` entries, in the
 * order the column holds them — position 0 is the card thumbnail, position 1
 * is the hover image, so the order is load-bearing.
 *
 * The cell looks like:
 *
 *     muskan2.png (https://…), image.png (https://…)
 *
 * Anchoring on the parenthesised http(s) URL rather than splitting on ", "
 * matters: filenames in this export contain commas, spaces and their own
 * parentheses ("WhatsApp Image … PM (2).jpeg").
 */
function parseAttachments(cell) {
    const s = text(cell);
    if (s === null) return [];

    const attachments = [];
    const pattern = /\((https?:\/\/[^\s()]+)\)/g;
    let cursor = 0;
    let match;

    while ((match = pattern.exec(s)) !== null) {
        const filename = s
            .slice(cursor, match.index)
            .replace(/^\s*,\s*/, '')
            .trim();
        attachments.push({filename, url: match[1]});
        cursor = pattern.lastIndex;
    }

    // A cell that held something but yielded no URL is a shape we do not
    // understand — better to stop than to import a product with no photo.
    if (attachments.length === 0) {
        throw new Error(`could not find an attachment URL in Image cell: ${s.slice(0, 120)}`);
    }

    return attachments;
}

/** content-type → file extension, with the filename as a fallback. */
const MIME_EXTENSIONS = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/avif': '.avif',
    'image/gif': '.gif',
    'image/svg+xml': '.svg',
    'image/heic': '.heic',
};

function extensionFor(contentType, filename) {
    const mime = String(contentType || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
    if (MIME_EXTENSIONS[mime]) return MIME_EXTENSIONS[mime];

    const fromName = path.extname(filename || '').toLowerCase();
    if (/^\.(jpe?g|png|gif|webp|avif|svg|heic)$/.test(fromName)) {
        return fromName === '.jpeg' ? '.jpg' : fromName;
    }

    throw new Error(`unknown image type "${contentType || 'none'}" for ${filename || 'attachment'}`);
}

/**
 * Downloads one attachment into `dir` as `basename` + its real extension, and
 * returns the site-relative path to it.
 *
 * Throws on any non-2xx — a 403 means the export's signed URLs have expired
 * and the CSV needs retaking. Callers let that abort the whole import.
 */
async function downloadAttachment(attachment, {dir, basename, urlPrefix}) {
    const res = await fetch(attachment.url);
    if (!res.ok) {
        const expired = res.status === 403 || res.status === 410;
        throw new Error(
            `HTTP ${res.status} downloading ${attachment.filename || attachment.url}` +
                (expired
                    ? ' — the signed URLs in this export have expired; re-export the ' +
                      'Products table from Airtable and run this again'
                    : ''),
        );
    }

    const filename = `${basename}${extensionFor(res.headers.get('content-type'), attachment.filename)}`;

    await fsp.writeFile(path.join(dir, filename), Buffer.from(await res.arrayBuffer()));
    return `${urlPrefix}/${filename}`;
}

/** The dry-run stand-in for a path we would otherwise learn from the response. */
function guessLocalPath(attachment, {basename, urlPrefix}) {
    return `${urlPrefix}/${basename}${path.extname(attachment.filename) || '.jpg'}`;
}

// ── CSV rows → seed rows ─────────────────────────────────────────────

/**
 * Maps one parsed CSV record onto the seed shape.
 *
 * `id` is the slug of the name: the CSV export carries no record id, and the
 * name is the only stable key it does have, so re-running updates rows in
 * place. `maker` has no column in this export and stays null.
 *
 * `position` is the row's index in the export. The hero backdrop is the first
 * background in table order, and nothing else on the row can reconstruct that
 * order once the catalogue is sorted for display.
 */
function toRow(record, slug, position) {
    return {
        id: `giftyra-${slug}`,
        position,
        name: text(record[COLUMNS.name]),
        description: text(record[COLUMNS.description]),
        price: money(record[COLUMNS.price]),
        compare_at_price: money(record[COLUMNS.compare_at_price]),
        // Stored as-is; the API derives it from the prices when it is blank
        // and rescales Airtable's 0.2-means-20% percent fields.
        discount_percent: num(record[COLUMNS.discount_percent]),
        category: text(record[COLUMNS.category]),
        maker: null,
        rating: num(record[COLUMNS.rating]),
        stock: num(record[COLUMNS.stock]),
        stock_status: text(record[COLUMNS.stock_status]),
        featured: bool(record[COLUMNS.featured]),
        // Both filled in by the caller, which is where the downloads happen.
        background_image: null,
        images: [],
    };
}

// ── Main ─────────────────────────────────────────────────────────────

async function main() {
    if (!fs.existsSync(CSV_PATH)) {
        throw new Error(`no export at ${CSV_PATH}`);
    }

    const records = parse(fs.readFileSync(CSV_PATH), {
        // `bom` strips the leading ﻿ Excel/Airtable put in front of the
        // first header, which would otherwise make the Name column unfindable.
        bom: true,
        columns: true,
        skip_empty_lines: true,
        // Descriptions contain commas, quotes and newlines; relax_column_count
        // keeps a stray trailing comma in a row from killing the whole parse.
        relax_column_count: true,
    });
    console.log(`[import] parsed ${records.length} rows from seed/airtable-export.csv`);

    const missing = Object.values(COLUMNS).filter((column) => !(column in (records[0] || {})));
    if (missing.length) {
        throw new Error(`export is missing expected column(s): ${missing.join(', ')}`);
    }

    const rows = [];
    const skipped = [];
    const slugs = new Set();

    for (const [index, record] of records.entries()) {
        // The CSV line number, counting the header, so a complaint below can
        // be found in a text editor.
        const line = index + 2;

        const name = text(record[COLUMNS.name]);
        if (!name) {
            skipped.push(`line ${line}: no Name`);
            continue;
        }

        // Two products with the same name would share an id and overwrite
        // each other's photos; suffix the later one instead.
        let slug = slugify(name);
        if (slugs.has(slug)) {
            let n = 2;
            while (slugs.has(`${slug}-${n}`)) n += 1;
            slug = `${slug}-${n}`;
        }
        slugs.add(slug);

        const row = toRow(record, slug, index);
        const attachments = parseAttachments(record[COLUMNS.image]);

        if (!attachments.length) skipped.push(`line ${line}: "${name}" has no image (kept anyway)`);

        for (const [position, attachment] of attachments.entries()) {
            const target = {
                dir: IMAGE_DIR,
                basename: `${slug}-${position + 1}`,
                urlPrefix: IMAGE_URL_PREFIX,
            };
            row.images.push(
                DRY_RUN
                    ? guessLocalPath(attachment, target)
                    : await downloadAttachment(attachment, target),
            );
        }

        // Background is optional and rare — only a few rows carry one, and the
        // first of those becomes the hero backdrop. One image per row is all a
        // backdrop can be, so any extras in the cell are ignored.
        const [background] = parseAttachments(record[COLUMNS.background_image]);
        if (background) {
            const target = {
                dir: BACKGROUND_DIR,
                basename: slug,
                urlPrefix: BACKGROUND_URL_PREFIX,
            };
            row.background_image = DRY_RUN
                ? guessLocalPath(background, target)
                : await downloadAttachment(background, target);
        }

        console.log(
            `  ✓ ${name} — ${row.images.length} image(s)` +
                (row.background_image ? ', + background' : '') +
                (row.featured ? ' ★ featured' : ''),
        );
        rows.push(row);
    }

    const imageCount = rows.reduce((total, row) => total + row.images.length, 0);
    const backgroundCount = rows.filter((row) => row.background_image).length;
    const featuredCount = rows.filter((row) => row.featured).length;
    const tally =
        `${rows.length} products, ${imageCount} product images, ` +
        `${backgroundCount} background image(s), ${featuredCount} featured`;

    if (DRY_RUN) {
        console.log(`[import] dry run — would write ${tally}`);
        for (const note of skipped) console.log(`  – ${note}`);
        return;
    }

    fs.writeFileSync(SEED_PATH, `${JSON.stringify(rows, null, 4)}\n`);
    console.log(`[import] wrote seed/products.json (${tally})`);

    // The seeder owns every write to SQLite — this script only produces the
    // file it reads.
    seedFromFile({reset: RESET});

    for (const note of skipped) console.log(`  – skipped ${note}`);
    console.log(
        `[import] done — ${tally}` +
            (skipped.length ? `, ${skipped.length} row(s) flagged above` : ''),
    );
}

// Both download directories have to exist before the first write.
fs.mkdirSync(IMAGE_DIR, {recursive: true});
fs.mkdirSync(BACKGROUND_DIR, {recursive: true});

main().catch((err) => {
    console.error(`[import] failed: ${err.message || err}`);
    console.error('[import] nothing was written to products.json or the database.');
    process.exitCode = 1;
});
