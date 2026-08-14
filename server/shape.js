/**
 * Turns a `products` row into the object the site components expect.
 *
 * This is the logic that used to live in `normaliseRecord()` in
 * site/src/hooks/useProducts.js. The field-name guessing is gone — the
 * columns are ours now — but the two derivations the UI depends on moved
 * here verbatim in spirit:
 *
 *   • `discountPercent`, derived from the two prices when the column is blank
 *   • `resolveStock()`, which decides whether a product can be bought
 *
 * Empty cells come out as '' or null — never `undefined` and never a
 * stand-in 0 — so a component can skip rendering that element.
 */

/**
 * Stock-status text that means "you cannot buy this". Compared lowercase, so
 * "Out of Stock", "OUT OF STOCK" and "sold out" all match.
 */
export const OUT_OF_STOCK_LABELS = [
    'out of stock',
    'sold out',
    'unavailable',
    'no',
    'false',
    'discontinued',
];

/** Numbers, or null when the cell is genuinely empty (never 0 by accident). */
function toNumber(value) {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

/** Text, or '' — so `.trim()`/`.toLowerCase()` in the UI are always safe. */
function toText(value) {
    if (value === undefined || value === null) return '';
    return String(value).trim();
}

/**
 * Resolves availability from `stock_status` and `stock`.
 *
 * The explicit status column wins when it is set — a shop owner marking
 * something sold out should override a stale quantity. Falls back to the
 * quantity, and finally to "assume available" when the row tracks neither.
 */
export function resolveStock(row) {
    const quantity = toNumber(row.stock);
    const statusText = toText(row.stock_status);

    if (statusText) {
        const outOfStock = OUT_OF_STOCK_LABELS.includes(statusText.toLowerCase());
        return {stock: quantity, stockStatus: statusText, inStock: !outOfStock};
    }

    if (quantity !== null) {
        return {stock: quantity, stockStatus: '', inStock: quantity > 0};
    }

    return {stock: null, stockStatus: '', inStock: true};
}

/**
 * The "−20%" badge.
 *
 * Prefers the stored `discount_percent`; otherwise derives it from the
 * original price, guarding against an original that is <= the live price.
 * A fraction (0.2, as an Airtable percent field stores 20%) is read as 20%.
 */
export function resolveDiscount(price, compareAtPrice, storedPercent) {
    let discountPercent = toNumber(storedPercent) ?? 0;

    if (!discountPercent && compareAtPrice && price && compareAtPrice > price) {
        discountPercent = ((compareAtPrice - price) / compareAtPrice) * 100;
    }
    if (discountPercent > 0 && discountPercent < 1) discountPercent *= 100;

    return discountPercent > 0 ? Math.round(discountPercent) : 0;
}

/**
 * @param {object}   row    A row from `products`.
 * @param {string[]} images Its `product_images` urls, already in position order.
 */
export function shapeProduct(row, images = []) {
    const price = toNumber(row.price);
    const compareAtPrice = toNumber(row.compare_at_price);
    const rating = toNumber(row.rating);

    return {
        id: row.id,
        name: toText(row.name),
        description: toText(row.description),
        price,
        // Only surface an original price when it is actually higher.
        compareAtPrice:
            compareAtPrice && price !== null && compareAtPrice > price ? compareAtPrice : null,
        discountPercent: resolveDiscount(price, compareAtPrice, row.discount_percent),
        category: toText(row.category),
        maker: toText(row.maker),
        rating: rating !== null && rating > 0 ? rating : null,
        featured: Boolean(row.featured),
        images,
        // Convenience alias for the grid, which only ever shows the first.
        image: images[0] || '',
        // Site-relative path to this row's Background attachment, or null.
        // Only a handful of rows carry one; /api/site-settings picks the
        // first so the client never has to scan the catalogue for it.
        backgroundImage: toText(row.background_image) || null,
        ...resolveStock(row),
    };
}
