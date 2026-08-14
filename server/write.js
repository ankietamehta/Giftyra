/**
 * The one place rows are written, shared by seed.js and import-airtable.js so
 * both fill the same columns the same way.
 */

/** Numbers, or null — an empty cell must not become 0. */
function num(value) {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

/** Trimmed text, or null. */
function text(value) {
    if (value === undefined || value === null) return null;
    const s = String(value).trim();
    return s === '' ? null : s;
}

/**
 * Inserts or updates one product and replaces its image list.
 *
 * @param {import('better-sqlite3').Database} db
 * @param {object} product  Plain object using the snake_case column names,
 *                          plus `images: string[]` of site-relative paths.
 */
export function upsertProduct(db, product) {
    db.prepare(
        `INSERT INTO products
             (id, name, description, price, compare_at_price, discount_percent,
              category, maker, rating, stock, stock_status, featured,
              background_image, position)
         VALUES
             (@id, @name, @description, @price, @compare_at_price, @discount_percent,
              @category, @maker, @rating, @stock, @stock_status, @featured,
              @background_image, @position)
         ON CONFLICT(id) DO UPDATE SET
             name             = excluded.name,
             description      = excluded.description,
             price            = excluded.price,
             compare_at_price = excluded.compare_at_price,
             discount_percent = excluded.discount_percent,
             category         = excluded.category,
             maker            = excluded.maker,
             rating           = excluded.rating,
             stock            = excluded.stock,
             stock_status     = excluded.stock_status,
             featured         = excluded.featured,
             background_image = excluded.background_image,
             position         = excluded.position`,
    ).run({
        id: String(product.id),
        name: text(product.name) ?? '',
        description: text(product.description),
        price: num(product.price),
        compare_at_price: num(product.compare_at_price),
        discount_percent: num(product.discount_percent),
        category: text(product.category),
        maker: text(product.maker),
        rating: num(product.rating),
        stock: num(product.stock),
        stock_status: text(product.stock_status),
        featured: product.featured ? 1 : 0,
        background_image: text(product.background_image),
        // Row order in the source export; 0 for rows that never had one.
        position: num(product.position) ?? 0,
    });

    // Replace rather than merge: the source is the truth about which photos a
    // product has, and about the order they appear in.
    db.prepare('DELETE FROM product_images WHERE product_id = ?').run(String(product.id));

    const insertImage = db.prepare(
        'INSERT INTO product_images (product_id, url, position) VALUES (?, ?, ?)',
    );
    (product.images || []).filter(Boolean).forEach((url, position) => {
        insertImage.run(String(product.id), String(url), position);
    });
}
