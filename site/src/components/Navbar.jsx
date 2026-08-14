import {motion} from 'framer-motion';

import {SITE, whatsappLink} from '../config/site';

/**
 * Slim sticky header. Doubles as the router for the two "pages" — the app is
 * small enough that a route library would be more ceremony than value.
 *
 * ── ONE BAR, ONE EMPHASIS ────────────────────────────────────────────
 * Reading left to right: logo, the Shop/Profile tabs, the two social links,
 * the basket. Weight falls off across that order, and the ACTIVE TAB IS THE
 * ONLY FILLED PILL in the bar — everything to the right of it is ghost. That
 * is what stops the row reading as two competing groups of chrome.
 *
 * The bar carries no account avatar: the Profile tab is the way in, and a
 * portrait sitting beside it only said the same thing twice. The profile
 * page keeps its own.
 *
 * WhatsApp and Instagram are icon-only for the same reason: they are secondary
 * destinations, and a labelled pill next to a labelled tab reads as a second
 * set of tabs. They keep their names in `aria-label`/`title`.
 *
 * There is no "View Our Creations" button — the Shop tab is that button.
 * Pressing Shop while already on the shop page scrolls to the grid.
 * ─────────────────────────────────────────────────────────────────────
 *
 * The bar never wraps. Below `sm` the tab labels and the two social icons drop
 * out, leaving logo · tabs · basket, which fits inside 375px with room to
 * spare.
 */

function WhatsAppIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M17.47 14.38c-.29-.15-1.7-.84-1.96-.93-.26-.1-.45-.15-.64.14s-.74.93-.9 1.12c-.17.2-.33.22-.62.08a8.02 8.02 0 0 1-2.36-1.46 8.85 8.85 0 0 1-1.63-2.03c-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.5.14-.18.19-.3.29-.5.1-.19.05-.36-.02-.5-.08-.15-.65-1.56-.89-2.13-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 .98-1 2.38s1.02 2.76 1.17 2.96c.14.19 2.02 3.08 4.9 4.32.68.3 1.21.47 1.63.6.68.22 1.31.19 1.8.11.55-.08 1.7-.69 1.94-1.36.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33Z" />
            <path d="M12.04 2C6.6 2 2.18 6.42 2.18 11.86c0 1.74.46 3.44 1.32 4.94L2 22l5.36-1.4a9.83 9.83 0 0 0 4.68 1.19h.01c5.43 0 9.85-4.42 9.85-9.86A9.79 9.79 0 0 0 12.04 2Zm0 17.94h-.01a8.2 8.2 0 0 1-4.16-1.14l-.3-.18-3.09.81.83-3.02-.2-.31a8.13 8.13 0 0 1-1.25-4.34c0-4.52 3.68-8.2 8.2-8.2a8.16 8.16 0 0 1 8.18 8.2c0 4.52-3.68 8.18-8.2 8.18Z" />
        </svg>
    );
}

function InstagramIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
        >
            <rect x="3" y="3" width="18" height="18" rx="5.5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
        </svg>
    );
}

/* Every non-tab control in the bar shares this ghost treatment, so the active
   tab's magenta fill is the only strong note in the row. */
const GHOST =
    'shrink-0 items-center justify-center rounded-full border border-magenta/25 bg-white/70 ' +
    'text-maroon-muted shadow-soft transition-colors hover:border-magenta/50 hover:bg-white ' +
    'hover:text-magenta motion-reduce:transition-none';

const ICON_BUTTON = `hidden h-9 w-9 sm:inline-flex ${GHOST}`;

export default function Navbar({page, onNavigate, cartCount, onOpenCart, onBrowse}) {
    const tabs = [
        {key: 'shop', label: 'Shop', icon: '🧶'},
        {key: 'profile', label: 'Profile', icon: '👜'},
    ];

    return (
        <header className="sticky top-0 z-50 border-b border-magenta/10 bg-cream/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl flex-nowrap items-center gap-2 px-4 py-3 sm:gap-3">
                <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    className="mr-auto flex min-w-0 items-center gap-2 text-left"
                >
                    <span className="text-2xl" aria-hidden="true">
                        🧶
                    </span>
                    <span className="truncate font-script text-2xl leading-none text-maroon sm:text-3xl">
                        {SITE.name}
                    </span>
                </button>

                {/* The only filled pill in the bar rides in here. */}
                <nav className="flex shrink-0 items-center gap-1 rounded-full bg-white/70 p-1 shadow-soft">
                    {tabs.map((tab) => {
                        const active = page === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                /* Pressing the tab you are already on is the
                                   "take me to the goods" gesture, which is the
                                   job the old View Our Creations pill did. */
                                onClick={() =>
                                    active && tab.key === 'shop' ? onBrowse() : onNavigate(tab.key)
                                }
                                aria-current={active ? 'page' : undefined}
                                className="relative rounded-full px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4"
                            >
                                {active && (
                                    <motion.span
                                        layoutId="nav-pill"
                                        className="absolute inset-0 rounded-full bg-magenta"
                                        transition={{type: 'spring', stiffness: 400, damping: 32}}
                                    />
                                )}
                                <span
                                    className={`relative z-10 ${active ? 'text-white' : 'text-maroon-muted'}`}
                                >
                                    <span aria-hidden="true">{tab.icon}</span>
                                    <span className="ml-1.5 hidden sm:inline">{tab.label}</span>
                                </span>
                            </button>
                        );
                    })}
                </nav>

                {/* Secondary destinations: icon only, and gone on small screens
                    where the bar has no width to spare. */}
                <a
                    href={whatsappLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ICON_BUTTON}
                    aria-label="Shop on WhatsApp"
                    title="Shop on WhatsApp"
                >
                    <WhatsAppIcon />
                </a>

                <a
                    href={SITE.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ICON_BUTTON}
                    aria-label={`Giftyra on Instagram (${SITE.instagramHandle})`}
                    title={SITE.instagramHandle}
                >
                    <InstagramIcon />
                </a>

                <button
                    type="button"
                    onClick={onOpenCart}
                    className={`flex h-9 gap-1.5 px-3 ${GHOST}`}
                >
                    <span aria-hidden="true">🛒</span>
                    <span className="text-sm font-bold text-maroon">{cartCount}</span>
                    <span className="sr-only">items in basket — open basket</span>
                </button>
            </div>
        </header>
    );
}
