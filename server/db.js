/**
 * The SQLite connection, shared by the API, the seeder and the importer.
 *
 * Opening the database also applies `schema.sql`, which is written with
 * `CREATE TABLE IF NOT EXISTS` — so a fresh checkout gets its tables on the
 * first run and an existing file is left alone.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import Database from 'better-sqlite3';

// Side-effect import: fills process.env before DB_PATH is read below.
import './env.js';

export const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');

/** Where the catalogue lives. Override with DB_PATH in `.env`. */
export const DB_PATH = process.env.DB_PATH
    ? path.resolve(ROOT_DIR, process.env.DB_PATH)
    : path.join(SERVER_DIR, 'data', 'giftyra.db');

/**
 * Columns added to `products` after the first release.
 *
 * `CREATE TABLE IF NOT EXISTS` only builds the table when it is missing, so a
 * database created before these columns existed would never gain them and
 * every query naming one would fail. Adding them here keeps an existing
 * giftyra.db working without a delete-and-reimport.
 */
const ADDED_COLUMNS = [
    ['background_image', 'TEXT'],
    ['position', 'INTEGER NOT NULL DEFAULT 0'],
];

function applyMigrations(db) {
    const existing = new Set(db.prepare('PRAGMA table_info(products)').all().map((c) => c.name));

    for (const [column, definition] of ADDED_COLUMNS) {
        if (existing.has(column)) continue;
        db.exec(`ALTER TABLE products ADD COLUMN ${column} ${definition}`);
        console.log(`[db] added products.${column}`);
    }
}

export function openDatabase() {
    fs.mkdirSync(path.dirname(DB_PATH), {recursive: true});

    const db = new Database(DB_PATH);
    // Cascade deletes from products to product_images, and let readers carry
    // on while the importer writes.
    db.pragma('foreign_keys = ON');
    db.pragma('journal_mode = WAL');

    db.exec(fs.readFileSync(path.join(SERVER_DIR, 'schema.sql'), 'utf8'));
    applyMigrations(db);
    return db;
}
