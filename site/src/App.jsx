import {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';

import {SITE} from './config/site';
import {CATEGORY_ICONS, DEFAULT_CATEGORY_ICON} from './config/categories';
import {useProducts} from './hooks/useProducts';
import {useSiteSettings} from './hooks/useSiteSettings';

import ThreadCursor from './components/ThreadCursor';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import CategoryNav from './components/CategoryNav';
import ProductGrid from './components/ProductGrid';
import ProductModal from './components/ProductModal';
import ProfilePage from './components/ProfilePage';
import CartDrawer from './components/CartDrawer';
import DataSourceNotice from './components/DataSourceNotice';

/** Non-blocking toast shown when something is added to the basket. */
function Toast({message}) {
    return (
        <motion.div
            initial={{opacity: 0, y: 24, scale: 0.95}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.97}}
            transition={{type: 'spring', stiffness: 400, damping: 30}}
            className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-maroon
                       px-5 py-2.5 text-sm font-semibold text-white shadow-lift"
            role="status"
        >
            {message}
        </motion.div>
    );
}

export default function App() {
    const {products, loading, error} = useProducts();
    const {heroBackground} = useSiteSettings();

    const [page, setPage] = useState('shop');
    const [category, setCategory] = useState('all');
    const [query, setQuery] = useState('');
    // {product, originEl} — the card image the detail view zooms out of.
    // Absent when a product is opened from somewhere without one, in which
    // case the view just fades in.
    const [selected, setSelected] = useState(null);
    const openProduct = (product, originEl = null) => setSelected({product, originEl});
    // The basket is a {productId: qty} map rather than a list of products, so a
    // second "Add" bumps the quantity instead of stacking a duplicate row, and
    // the drawer's −/+ controls have something to move.
    const [cart, setCart] = useState({});
    const [cartOpen, setCartOpen] = useState(false);
    const [toast, setToast] = useState(null);

    /**
     * Filter pills built from the Category values the records actually carry,
     * with their counts. Records with an empty Category simply don't add one.
     */
    const categories = useMemo(() => {
        const tally = new Map();
        products.forEach((p) => {
            if (!p.category) return;
            tally.set(p.category, (tally.get(p.category) || 0) + 1);
        });

        return [
            {key: 'all', label: 'All', icon: '🧺', count: products.length},
            ...[...tally.entries()]
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([key, count]) => ({
                    key,
                    label: key,
                    icon: CATEGORY_ICONS[key] || DEFAULT_CATEGORY_ICON,
                    count,
                })),
        ];
    }, [products]);

    /**
     * The grid's contents: the catalogue filtered by pill and search box, with
     * the Featured rows pulled to the front.
     *
     * The API already sorts featured-first, but that only holds for the whole
     * catalogue — a filtered slice has to be re-sorted to keep the promise
     * within it. Array#sort is stable, so ties keep the API's ordering (name,
     * A→Z) rather than being shuffled into some other arrangement.
     */
    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return products
            .filter((p) => {
                const matchesCategory = category === 'all' || p.category === category;
                if (!matchesCategory) return false;
                if (!q) return true;
                return (
                    p.name.toLowerCase().includes(q) ||
                    (p.description || '').toLowerCase().includes(q) ||
                    (p.category || '').toLowerCase().includes(q)
                );
            })
            .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }, [products, category, query]);

    /**
     * The basket, resolved against the live catalogue on every render. Keeping
     * only quantities in state means a line always carries the product's
     * current name, price and image rather than a copy taken when it was added.
     */
    const cartLines = useMemo(
        () => products.filter((p) => cart[p.id] > 0).map((p) => ({...p, qty: cart[p.id]})),
        [products, cart],
    );
    const cartCount = cartLines.reduce((sum, l) => sum + l.qty, 0);
    const cartTotal = cartLines.reduce((sum, l) => sum + (l.price || 0) * l.qty, 0);

    /** Moves one product's quantity by `delta`, dropping the line at zero. */
    const changeQty = (product, delta) => {
        setCart((prev) => {
            const next = {...prev};
            const qty = (next[product.id] || 0) + delta;
            if (qty > 0) next[product.id] = qty;
            else delete next[product.id];
            return next;
        });
    };

    /** The card/modal "Add" path — one more, and say so. */
    const addToCart = (product) => {
        changeQty(product, 1);
        setToast(`${product.name} added to your basket`);
        window.clearTimeout(addToCart.timer);
        addToCart.timer = window.setTimeout(() => setToast(null), 2200);
    };

    const scrollToShop = () => {
        setPage('shop');
        // A long smooth scroll is exactly the kind of movement reduced motion
        // is asking us not to make, so jump instead.
        const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth';
        // Wait a tick so the section exists if we've just switched pages.
        requestAnimationFrame(() => {
            document.getElementById('creations')?.scrollIntoView({behavior});
        });
    };

    return (
        <div className="relative min-h-screen">
            {/* Stacking ladder: backdrop -z-10, page content z-10, navbar z-50,
                modals/drawer/toast z-60+. All four live in this one stacking
                context, so the order is decided here and nowhere else. */}
            {heroBackground && (
                <div
                    className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-fixed bg-center"
                    style={{
                        backgroundImage: `url(${heroBackground})`,
                        opacity: SITE.backgroundOpacity,
                    }}
                    aria-hidden="true"
                />
            )}

            <ThreadCursor />

            <Navbar
                page={page}
                onNavigate={setPage}
                cartCount={cartCount}
                onOpenCart={() => setCartOpen(true)}
                onBrowse={scrollToShop}
            />

            <main className="relative z-10">
                <AnimatePresence mode="wait">
                    {page === 'shop' ? (
                        <motion.div
                            key="shop"
                            initial={{opacity: 0}}
                            animate={{opacity: 1}}
                            exit={{opacity: 0}}
                            transition={{duration: 0.25}}
                        >
                            <Hero background={heroBackground} />

                            {/* The stitched rule that used to sit here is gone,
                                and with it the ~104px it occupied. The section
                                now owns its own top padding rather than leaning
                                on the hero's bottom margin for the break — which
                                also gives `scroll-mt-20` somewhere to land when
                                the Shop tab jumps here. */}
                            <section id="creations" className="scroll-mt-20 pb-20 pt-3 sm:pt-4">
                                

                                <div className="px-4">
                                    <DataSourceNotice error={error} />
                                </div>

                                <CategoryNav
                                    categories={categories}
                                    active={category}
                                    onChange={setCategory}
                                    query={query}
                                    onQueryChange={setQuery}
                                />

                                <div className="mx-auto mt-8 max-w-6xl px-4">
                                    <ProductGrid
                                        products={visible}
                                        loading={loading}
                                        onOpen={openProduct}
                                        onAdd={addToCart}
                                    />
                                </div>
                            </section>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="profile"
                            initial={{opacity: 0}}
                            animate={{opacity: 1}}
                            exit={{opacity: 0}}
                            transition={{duration: 0.25}}
                        >
                            <ProfilePage
                                products={products}
                                onOpenProduct={openProduct}
                                loading={loading}
                                error={error}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* ── Footer ───────────────────────────────────────────────── */}
            <footer className="relative z-10 border-t border-magenta/10 bg-white/40 py-10">
                <div className="mx-auto max-w-6xl px-4 text-center">
                    <p className="font-script text-3xl text-maroon">{SITE.name}</p>
                    <p className="mt-1 text-sm text-maroon-muted">{SITE.tagline}</p>
                    <a
                        href={SITE.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-block text-sm font-semibold text-magenta hover:underline"
                    >
                        {SITE.instagramHandle}
                    </a>
                </div>
            </footer>

            <AnimatePresence>
                {selected && (
                    <ProductModal
                        product={selected.product}
                        originEl={selected.originEl}
                        onClose={() => setSelected(null)}
                        onAdd={(p) => {
                            addToCart(p);
                            setSelected(null);
                        }}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {cartOpen && (
                    <CartDrawer
                        lines={cartLines}
                        total={cartTotal}
                        onChange={changeQty}
                        onClear={() => setCart({})}
                        onClose={() => setCartOpen(false)}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>{toast && <Toast message={toast} />}</AnimatePresence>
        </div>
    );
}
