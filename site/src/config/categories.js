/**
 * Category presentation.
 *
 * The filter pills are built from the Category values the catalogue actually
 * carries (see App.jsx) — this file only decides which emoji sits on each one.
 * A category with no entry here still works; it just gets the default icon.
 */

/** Icons for known category names; anything else falls back to the default. */
export const CATEGORY_ICONS = {
    Crochet: '🧶',
    Keychains: '🔑',
    Keychain: '🔑',
    Hampers: '🎁',
    Hamper: '🎁',
    Accessories: '🎀',
    Bouquets: '💐',
    Flowers: '💐',
    Toys: '🧸',
    Home: '🏡',
};

export const DEFAULT_CATEGORY_ICON = '✨';
