

export const SITE = {
    // ── Brand ────────────────────────────────────────────────────────
    // Change `name` here and it updates the logo, nav and footer throughout
    // the app. The <title> lives in index.html.
    name: 'Giftyra',
    tagline: 'Woven with Love, Delivered with Joy',
    

    // ── Links ────────────────────────────────────────────────────────
    instagramHandle: '@gift.yra',
    instagramUrl: 'https://instagram.com/gift.yra',

    // Replace with the real number in international format, no "+" or spaces.
    whatsappNumber: '910000000000',
    whatsappMessage: 'Hi Giftyra! I would love to order something handmade ✨',

    currency: '₹',

    // ── Palette (mirrors tailwind.config.js — kept here for SVG/inline use) ──
    colors: {
        cream: '#FDF0F3',
        magenta: '#E91E8C',
        magentaSoft: '#F7A8D0',
        maroon: '#3B0F1A',
    },

    // ── Swappable imagery ────────────────────────────────────────────
    // No `hero` key: that one comes from the catalogue now (see above).
    backgrounds: {
        products: null, // behind the product grid section
        profile: null, // behind the profile page
    },

    // How strongly a supplied background image shows through (0–1) —
    // including the hero's, wherever it came from.
    backgroundOpacity: 0.7,
};

/** Builds a wa.me deep link with the prefilled enquiry message. */
export function whatsappLink(extra = '') {
    const text = encodeURIComponent(
        extra ? `${SITE.whatsappMessage}\n\n${extra}` : SITE.whatsappMessage,
    );
    return `https://wa.me/${SITE.whatsappNumber}?text=${text}`;
}

/** Formats a number as a price string, tolerating null/undefined. */
export function formatPrice(value) {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
    return `${SITE.currency}${Number(value).toLocaleString('en-IN')}`;
}

/**
 * The itemised order message, as a wa.me deep link.
 *
 * Separate from `whatsappLink()`, which is the generic "I'd love to order
 * something" enquiry — this one lists what is actually in the basket. A line's
 * price is only quoted when the record carries one, so a product with an empty
 * Price cell reads as "• Name × 2" rather than "• Name × 2 — —".
 *
 * `lines` are cart lines: products with a `qty` on them.
 * Returns null when there is nothing to order.
 */
export function whatsappOrderLink(lines, total) {
    if (!SITE.whatsappNumber || !lines.length) return null;

    const body = lines
        .map((l) => `• ${l.name} × ${l.qty}${l.price ? ` — ${formatPrice(l.price * l.qty)}` : ''}`)
        .join('\n');

    const text = `Hi ${SITE.name}! I'd like to order:\n\n${body}\n\nTotal: ${formatPrice(total)}`;
    return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
