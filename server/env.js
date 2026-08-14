/**
 * Loads `.env` before anything reads `process.env`.
 *
 * Checked in order, first value wins: the project root (where `.env.example`
 * lives) and then `server/.env`, so keeping the file next to the server also
 * works. Imported by db.js, which every entry point pulls in.
 */

import path from 'node:path';
import {fileURLToPath} from 'node:url';

import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
    path: [path.resolve(here, '..', '.env'), path.resolve(here, '.env')],
    quiet: true,
});
