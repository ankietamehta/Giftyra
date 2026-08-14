/**
 * The signed-in account shown on the Profile page.
 *
 * The database only holds the catalogue, so there is no orders or wishlist
 * table to read yet. Rather than inventing products, the order history and
 * saved items are assembled from the REAL products fetched from the API —
 * nothing here fabricates a catalogue entry.
 *
 * When an orders table exists, swap `buildOrders`/`buildFavourites` for a
 * fetch: the components only depend on the shapes below.
 */

export const ACCOUNT = {
    name: 'Ankita Mehta',
    handle: '@ankita',
    joined: 'Member since March 2025',
    avatar: null, // falls back to a generated initials avatar
};

/** Cycled so the timeline shows a mix of stages rather than one flat status. */
const STATUSES = ['Delivered', 'Delivered', 'Shipped', 'Crafting'];

const DAYS_BETWEEN_ORDERS = 21;

function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
}

/**
 * Order history over the most recent catalogue items, newest first.
 * Returns [] when the catalogue hasn't loaded, so the timeline shows its
 * own empty state instead of rows pointing at nothing.
 */
export function buildOrders(products) {
    return products.slice(0, 6).map((product, i) => ({
        id: `GY-${1042 - i * 4}`,
        date: isoDaysAgo((i + 1) * DAYS_BETWEEN_ORDERS),
        status: STATUSES[i % STATUSES.length],
        product,
        qty: (i % 3) + 1,
    }));
}

/** Saved items: anything flagged Featured, else the next slice of the shelf. */
export function buildFavourites(products) {
    const featured = products.filter((p) => p.featured);
    if (featured.length) return featured.slice(0, 8);
    return products.slice(6, 13);
}

/**
 * Derives a playful "level" badge from whichever category the user has
 * ordered from most. Ties break toward the most recent order.
 */
const BADGES = {
    Crochet: {label: 'Crochet Explorer', icon: '🧶'},
    Keychains: {label: 'Keychain Collector', icon: '🔑'},
    Hampers: {label: 'Hamper Hero', icon: '🎁'},
    Accessories: {label: 'Accessory Artist', icon: '🎀'},
};

export function deriveBadge(orders) {
    const tally = {};
    orders.forEach((o) => {
        const cat = o.product?.category;
        if (!cat) return;
        tally[cat] = (tally[cat] || 0) + (o.qty || 1);
    });

    const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
    if (!top) return {label: 'New Friend', icon: '✨', category: null, count: 0};

    const [category, count] = top;
    const badge = BADGES[category] || {label: `${category} Fan`, icon: '✨'};
    return {...badge, category, count};
}
